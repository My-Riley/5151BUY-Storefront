import { useState, useEffect, useRef, useCallback } from 'react';
import { storefrontApiMutation } from '@/src/graphql/client';
import { useChannels } from '@/src/state/channels';

interface UsePaymentIntentOptions {
    paymentMethod: string;
    enabled?: boolean;
}

interface UsePaymentIntentResult {
    clientSecret: string | null;
    loading: boolean;
    error: string | null;
    retry: () => void;
}

interface CacheEntry {
    intent: string;
    expiresAt: number;
}

const intentCache = new Map<string, CacheEntry>();
const ongoingRequests = new Map<string, Promise<string>>();
const CACHE_EXPIRATION_MS = 30 * 60 * 1000;
const STORAGE_KEY_PREFIX = 'stripe_intent_';

const loadCacheFromStorage = (): void => {
    if (typeof window === 'undefined') return;

    try {
        const now = Date.now();
        for (let i = 0; i < window.localStorage.length; i++) {
            const key = window.localStorage.key(i);
            if (key?.startsWith(STORAGE_KEY_PREFIX)) {
                const cached = window.localStorage.getItem(key);
                if (cached) {
                    const entry: CacheEntry = JSON.parse(cached);
                    if (entry.expiresAt > now) {
                        const cacheKey = key.replace(STORAGE_KEY_PREFIX, '');
                        intentCache.set(cacheKey, entry);
                    } else {
                        window.localStorage.removeItem(key);
                    }
                }
            }
        }
    } catch {
        // Ignore cache read errors
    }
};

const saveCacheToStorage = (cacheKey: string, entry: CacheEntry): void => {
    if (typeof window === 'undefined') return;

    try {
        const storageKey = `${STORAGE_KEY_PREFIX}${cacheKey}`;
        window.localStorage.setItem(storageKey, JSON.stringify(entry));
    } catch {
        // Ignore storage errors
    }
};

const removeCacheFromStorage = (cacheKey: string): void => {
    if (typeof window === 'undefined') return;

    try {
        const storageKey = `${STORAGE_KEY_PREFIX}${cacheKey}`;
        window.localStorage.removeItem(storageKey);
    } catch {
        // Ignore storage errors
    }
};

if (typeof window !== 'undefined') {
    loadCacheFromStorage();
}

export const usePaymentIntent = ({
    paymentMethod,
    enabled = true,
}: UsePaymentIntentOptions): UsePaymentIntentResult => {
    const ctx = useChannels();
    const [clientSecret, setClientSecret] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const retryCountRef = useRef(0);
    const maxRetries = 3;

    const fetchPaymentIntent = useCallback(async () => {
        if (
            paymentMethod !== 'stripe' &&
            paymentMethod !== 'card' &&
            paymentMethod !== 'stripe-alipay' &&
            paymentMethod !== 'stripe-wechatpay'
        ) {
            return;
        }

        const cacheKey = `${paymentMethod}-${ctx.channel}`;
        const cachedEntry = intentCache.get(cacheKey);
        const now = Date.now();

        if (cachedEntry) {
            if (cachedEntry.expiresAt > now) {
                setClientSecret(cachedEntry.intent);
                setLoading(false);
                return;
            } else {
                intentCache.delete(cacheKey);
                removeCacheFromStorage(cacheKey);
            }
        }

        const ongoingRequest = ongoingRequests.get(cacheKey);
        if (ongoingRequest) {
            try {
                const intent = await ongoingRequest;
                setClientSecret(intent);
                setLoading(false);
                return;
            } catch {
                return;
            }
        }

        setLoading(true);
        setError(null);

        const requestPromise: Promise<string> = (async (): Promise<string> => {
            try {
                const { createStripePaymentIntent } = await storefrontApiMutation(ctx)({
                    createStripePaymentIntent: true,
                });

                if (createStripePaymentIntent) {
                    const expiresAt = Date.now() + CACHE_EXPIRATION_MS;
                    const cacheEntry: CacheEntry = {
                        intent: createStripePaymentIntent,
                        expiresAt,
                    };
                    intentCache.set(cacheKey, cacheEntry);
                    saveCacheToStorage(cacheKey, cacheEntry);
                    setClientSecret(createStripePaymentIntent);
                    retryCountRef.current = 0;
                    setLoading(false);
                    ongoingRequests.delete(cacheKey);
                    return createStripePaymentIntent;
                } else {
                    throw new Error('Failed to create payment intent');
                }
            } catch (err) {
                const errorMessage =
                    (err instanceof Error ? err.message : String(err)) || 'Failed to fetch payment intent';
                setError(errorMessage);
                setLoading(false);
                ongoingRequests.delete(cacheKey);

                if (retryCountRef.current < maxRetries) {
                    retryCountRef.current += 1;
                    const delay = Math.pow(2, retryCountRef.current - 1) * 1000;
                    setTimeout(() => {
                        fetchPaymentIntent();
                    }, delay);
                }

                throw err;
            }
        })();

        ongoingRequests.set(cacheKey, requestPromise);

        try {
            await requestPromise;
        } catch {
            // Error handled above
        }
    }, [paymentMethod, ctx]);

    const retry = useCallback(() => {
        retryCountRef.current = 0;
        setError(null);
        fetchPaymentIntent();
    }, [fetchPaymentIntent]);

    useEffect(() => {
        if (enabled) {
            fetchPaymentIntent();
        }
    }, [enabled, fetchPaymentIntent]);

    return {
        clientSecret,
        loading,
        error,
        retry,
    };
};

export const clearPaymentIntentCache = () => {
    intentCache.clear();
    ongoingRequests.clear();

    if (typeof window !== 'undefined') {
        try {
            const keysToRemove: string[] = [];
            for (let i = 0; i < window.localStorage.length; i++) {
                const key = window.localStorage.key(i);
                if (key?.startsWith(STORAGE_KEY_PREFIX)) {
                    keysToRemove.push(key);
                }
            }
            keysToRemove.forEach(key => window.localStorage.removeItem(key));
        } catch {
            // Ignore storage errors
        }
    }
};
