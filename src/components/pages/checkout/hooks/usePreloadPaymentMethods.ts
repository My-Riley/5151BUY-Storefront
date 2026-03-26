import { useEffect, useRef, useState } from 'react';
import { storefrontApiQuery, storefrontApiMutation } from '@/src/graphql/client';
import { useChannels } from '@/src/state/channels';
import { AvailablePaymentMethodsType } from '@/src/graphql/selectors';

interface PreloadStatus {
    stripe: 'idle' | 'loading' | 'success' | 'error';
    braintree: 'idle' | 'loading' | 'success' | 'error';
}

interface UsePreloadPaymentMethodsOptions {
    eligiblePaymentMethods: AvailablePaymentMethodsType[];
    enabled?: boolean;
}

interface UsePreloadPaymentMethodsResult {
    status: PreloadStatus;
    isLoading: boolean;
    isComplete: boolean;
    hasError: boolean;
}

export const usePreloadPaymentMethods = ({
    eligiblePaymentMethods,
    enabled = true,
}: UsePreloadPaymentMethodsOptions): UsePreloadPaymentMethodsResult => {
    const ctx = useChannels();
    const [status, setStatus] = useState<PreloadStatus>({
        stripe: 'idle',
        braintree: 'idle',
    });
    const hasPreloadedRef = useRef(false);

    useEffect(() => {
        if (!enabled || hasPreloadedRef.current || eligiblePaymentMethods.length === 0) {
            return;
        }

        hasPreloadedRef.current = true;

        const hasStripe = eligiblePaymentMethods.some(m => m.code === 'stripe' || m.code === 'card');
        const hasBraintree = eligiblePaymentMethods.some(
            m => m.code === 'braintree' || m.code === 'paypal' || m.code.startsWith('braintree'),
        );

        if (hasStripe) {
            const cacheKey = `stripe-${ctx.channel}`;
            const storageKey = `stripe_intent_${cacheKey}`;

            let isCached = false;
            if (typeof window !== 'undefined') {
                try {
                    const cached = window.localStorage.getItem(storageKey);
                    if (cached) {
                        const entry = JSON.parse(cached);
                        if (entry.expiresAt > Date.now()) {
                            isCached = true;
                            setStatus(prev => ({ ...prev, stripe: 'success' }));
                        }
                    }
                } catch {
                    // Ignore cache read errors
                }
            }

            if (!isCached) {
                setStatus(prev => ({ ...prev, stripe: 'loading' }));

                storefrontApiMutation(ctx)({
                    createStripePaymentIntent: true,
                })
                    .then(({ createStripePaymentIntent }) => {
                        if (createStripePaymentIntent) {
                            setStatus(prev => ({ ...prev, stripe: 'success' }));
                        } else {
                            setStatus(prev => ({ ...prev, stripe: 'error' }));
                        }
                    })
                    .catch(() => {
                        setStatus(prev => ({ ...prev, stripe: 'error' }));
                    });
            }
        }

        if (hasBraintree) {
            const cacheKey = `braintree-${ctx.channel}`;
            const storageKey = `braintree_token_${cacheKey}`;

            let isCached = false;
            if (typeof window !== 'undefined') {
                try {
                    const cached = window.localStorage.getItem(storageKey);
                    if (cached) {
                        const entry = JSON.parse(cached);
                        if (entry.expiresAt > Date.now()) {
                            isCached = true;
                            setStatus(prev => ({ ...prev, braintree: 'success' }));
                        }
                    }
                } catch {
                    // Ignore cache read errors
                }
            }

            if (!isCached) {
                setStatus(prev => ({ ...prev, braintree: 'loading' }));

                storefrontApiQuery(ctx)({
                    generateBraintreeClientToken: [{ includeCustomerId: true }, true],
                })
                    .then(({ generateBraintreeClientToken }) => {
                        if (generateBraintreeClientToken) {
                            setStatus(prev => ({ ...prev, braintree: 'success' }));
                        } else {
                            setStatus(prev => ({ ...prev, braintree: 'error' }));
                        }
                    })
                    .catch(() => {
                        setStatus(prev => ({ ...prev, braintree: 'error' }));
                    });
            }
        }
    }, [eligiblePaymentMethods, enabled, ctx]);

    const isLoading = status.stripe === 'loading' || status.braintree === 'loading';
    const isComplete =
        (status.stripe === 'success' || status.stripe === 'idle') &&
        (status.braintree === 'success' || status.braintree === 'idle');
    const hasError = status.stripe === 'error' || status.braintree === 'error';

    return {
        status,
        isLoading,
        isComplete,
        hasError,
    };
};
