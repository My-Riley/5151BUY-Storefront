import { useState, useEffect, useRef, useCallback } from 'react';
import { storefrontApiQuery } from '@/src/graphql/client';
import { useChannels } from '@/src/state/channels';

interface UseBraintreeTokenOptions {
    paymentMethod: string;
    enabled?: boolean;
}

interface UseBraintreeTokenResult {
    clientToken: string | null;
    loading: boolean;
    error: string | null;
    retry: () => void;
}

interface CacheEntry {
    token: string;
    expiresAt: number;
}

const tokenCache = new Map<string, CacheEntry>();
const ongoingRequests = new Map<string, Promise<string>>();
const CACHE_EXPIRATION_MS = 30 * 60 * 1000;
const STORAGE_KEY_PREFIX = 'braintree_token_';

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
                        tokenCache.set(cacheKey, entry);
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

export const useBraintreeToken = ({
    paymentMethod,
    enabled = true,
}: UseBraintreeTokenOptions): UseBraintreeTokenResult => {
    const ctx = useChannels();
    const [clientToken, setClientToken] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const retryCountRef = useRef(0);
    const maxRetries = 3;

    const fetchBraintreeToken = useCallback(async () => {
        if (paymentMethod !== 'braintree' && paymentMethod !== 'paypal' && !paymentMethod.startsWith('braintree')) {
            return;
        }

        const cacheKey = `${paymentMethod}-${ctx.channel}`;
        const cachedEntry = tokenCache.get(cacheKey);
        const now = Date.now();

        if (cachedEntry) {
            if (cachedEntry.expiresAt > now) {
                setClientToken(cachedEntry.token);
                setLoading(false);
                return;
            } else {
                tokenCache.delete(cacheKey);
                removeCacheFromStorage(cacheKey);
            }
        }

        const ongoingRequest = ongoingRequests.get(cacheKey);
        if (ongoingRequest) {
            try {
                const token = await ongoingRequest;
                setClientToken(token);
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
                const { generateBraintreeClientToken } = await storefrontApiQuery(ctx)({
                    generateBraintreeClientToken: [{ includeCustomerId: true }, true],
                });

                if (generateBraintreeClientToken) {
                    const expiresAt = Date.now() + CACHE_EXPIRATION_MS;
                    const cacheEntry: CacheEntry = {
                        token: generateBraintreeClientToken,
                        expiresAt,
                    };
                    tokenCache.set(cacheKey, cacheEntry);
                    saveCacheToStorage(cacheKey, cacheEntry);
                    setClientToken(generateBraintreeClientToken);
                    retryCountRef.current = 0;
                    setLoading(false);
                    ongoingRequests.delete(cacheKey);
                    return generateBraintreeClientToken;
                } else {
                    throw new Error('Failed to generate Braintree client token');
                }
            } catch (err) {
                const errorMessage =
                    (err instanceof Error ? err.message : String(err)) || 'Failed to fetch Braintree token';
                setError(errorMessage);
                setLoading(false);
                ongoingRequests.delete(cacheKey);

                if (retryCountRef.current < maxRetries) {
                    retryCountRef.current += 1;
                    const delay = Math.pow(2, retryCountRef.current - 1) * 1000;
                    setTimeout(() => {
                        fetchBraintreeToken();
                    }, delay);
                }

                throw err;
            }
        })();

        ongoingRequests.set(cacheKey, requestPromise);

        try {
            await requestPromise;
        } catch {
            // Error already handled above
        }
    }, [paymentMethod, ctx]);

    const retry = useCallback(() => {
        retryCountRef.current = 0;
        setError(null);
        fetchBraintreeToken();
    }, [fetchBraintreeToken]);

    useEffect(() => {
        if (enabled) {
            fetchBraintreeToken();
        }
    }, [enabled, fetchBraintreeToken]);

    return {
        clientToken,
        loading,
        error,
        retry,
    };
};

export const clearBraintreeTokenCache = () => {
    tokenCache.clear();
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
