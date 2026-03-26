import React, { useState, useEffect } from 'react';
import styled from '@emotion/styled';
import { CreditCard, Wallet, Check, MoveLeft, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Stack, TH2, TP, Divider, ContentContainer, Link } from '@/src/components/atoms';
import { useTranslation } from 'next-i18next';
import { useRouter } from 'next/router';

import { loadStripe } from '@stripe/stripe-js';
import {
    Elements,
    CardNumberElement,
    CardExpiryElement,
    CardCvcElement,
    useStripe,
    useElements,
} from '@stripe/react-stripe-js';
import { ActiveOrderType, AvailablePaymentMethodsType, ActiveOrderSelector } from '@/src/graphql/selectors';
import { usePush } from '@/src/lib/redirect';
import { usePaymentIntent, clearPaymentIntentCache } from '../hooks/usePaymentIntent';
import { useBraintreeToken } from '../hooks/useBraintreeToken';
import { usePreloadPaymentMethods } from '../hooks/usePreloadPaymentMethods';
import { PaymentSkeleton } from './PaymentSkeleton';
import { VENDURE_HOST, storefrontApiMutation } from '@/src/graphql/client';
import { useChannels } from '@/src/state/channels';

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_KEY!);

let braintreeSDKPromise: Promise<typeof import('braintree-web')> | null = null;

const getBraintreeSDK = (): Promise<typeof import('braintree-web')> => {
    if (!braintreeSDKPromise) {
        braintreeSDKPromise = import('braintree-web');
    }
    return braintreeSDKPromise;
};

interface OrderPaymentProps {
    checkout: ActiveOrderType;
    eligiblePaymentMethods: AvailablePaymentMethodsType[];
}

export const OrderPayment: React.FC<OrderPaymentProps> = ({ checkout, eligiblePaymentMethods }) => {
    const [selectedMethod, setSelectedMethod] = useState('');

    usePreloadPaymentMethods({
        eligiblePaymentMethods,
        enabled: true,
    });

    useEffect(() => {
        const hasBraintree = eligiblePaymentMethods.some(
            m => m.code === 'braintree' || m.code === 'paypal' || m.code.startsWith('braintree'),
        );

        if (hasBraintree) {
            getBraintreeSDK().catch(() => {});
        }
    }, [eligiblePaymentMethods]);

    useEffect(() => {
        if (!selectedMethod && eligiblePaymentMethods.length > 0) {
            const stripeMethod = eligiblePaymentMethods.find(m => m.code === 'stripe');
            const alipayMethod = eligiblePaymentMethods.find(m => m.code === 'stripe-alipay');
            const wechatpayMethod = eligiblePaymentMethods.find(m => m.code === 'stripe-wechatpay');
            setSelectedMethod(
                stripeMethod?.code ||
                    alipayMethod?.code ||
                    wechatpayMethod?.code ||
                    eligiblePaymentMethods[0]?.code ||
                    'card',
            );
        }
    }, [eligiblePaymentMethods, selectedMethod]);

    useEffect(() => {
        if (checkout?.code) {
            clearPaymentIntentCache();
        }
    }, [checkout?.code]);

    const {
        clientSecret,
        loading: intentLoading,
        error: intentError,
        retry: retryIntent,
    } = usePaymentIntent({
        paymentMethod: selectedMethod,
        enabled:
            selectedMethod === 'stripe' ||
            selectedMethod === 'card' ||
            selectedMethod === 'stripe-alipay' ||
            selectedMethod === 'stripe-wechatpay',
    });

    const {
        clientToken: braintreeToken,
        loading: braintreeLoading,
        error: braintreeError,
        retry: retryBraintree,
    } = useBraintreeToken({
        paymentMethod: selectedMethod,
        enabled:
            selectedMethod === 'braintree' || selectedMethod === 'paypal' || selectedMethod.startsWith('braintree'),
    });

    const subtotal = checkout?.subTotalWithTax / 100 || 0;
    const shipping = checkout?.shippingWithTax / 100 || 0;
    const total = checkout?.totalWithTax / 100 || 0;

    const appearance = {
        theme: 'stripe' as const,
        variables: {
            fontFamily: 'inherit',
            spacingUnit: '4px',
            fontSizeBase: '16px',
            colorText: '#0e1b4d',
            colorTextPlaceholder: '#aab7c4',
            colorDanger: '#9e2146',
        },
    };

    const elementOptions = {
        appearance,
    };

    return (
        <Elements
            key={clientSecret || 'no-secret'}
            stripe={stripePromise}
            options={clientSecret ? { clientSecret, appearance } : undefined}>
            <PaymentContent
                checkout={checkout}
                eligiblePaymentMethods={eligiblePaymentMethods}
                selectedMethod={selectedMethod}
                setSelectedMethod={setSelectedMethod}
                clientSecret={clientSecret}
                braintreeToken={braintreeToken}
                braintreeLoading={braintreeLoading}
                braintreeError={braintreeError}
                retryBraintree={retryBraintree}
                elementOptions={elementOptions}
                total={total}
                subtotal={subtotal}
                shipping={shipping}
                intentLoading={intentLoading}
                intentError={intentError}
                retryIntent={retryIntent}
            />
        </Elements>
    );
};

interface PaymentContentProps {
    checkout: ActiveOrderType;
    eligiblePaymentMethods: AvailablePaymentMethodsType[];
    selectedMethod: string;
    setSelectedMethod: (method: string) => void;
    clientSecret: string | null;
    braintreeToken: string | null;
    braintreeLoading: boolean;
    braintreeError: string | null;
    retryBraintree: () => void;
    elementOptions: Record<string, unknown>;
    total: number;
    subtotal: number;
    shipping: number;
    intentLoading: boolean;
    intentError: string | null;
    retryIntent: () => void;
}

const PaymentContent: React.FC<PaymentContentProps> = ({
    checkout,
    eligiblePaymentMethods,
    selectedMethod,
    setSelectedMethod,
    clientSecret,
    braintreeToken,
    braintreeLoading,
    braintreeError,
    retryBraintree,
    elementOptions,
    total,
    subtotal,
    shipping,
    intentLoading,
    intentError,
    retryIntent,
}) => {
    const { t, i18n } = useTranslation('checkout');
    const router = useRouter();
    const stripe = useStripe();
    const elements = useElements();
    const push = usePush();
    const ctx = useChannels();

    const [language, setLanguage] = useState(i18n.language);

    useEffect(() => {
        const handleLanguageChange = (lng: string) => {
            setLanguage(lng);
        };

        i18n.on('languageChanged', handleLanguageChange);

        return () => {
            i18n.off('languageChanged', handleLanguageChange);
        };
    }, [i18n]);

    useEffect(() => {
        if (router.locale && router.locale !== language) {
            setLanguage(router.locale);
        }
    }, [router.locale, language]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [saveCard, setSaveCard] = useState(false);
    const [isNavigatingBack, setIsNavigatingBack] = useState(false);
    const [cardStates, setCardStates] = useState<{
        cardNumber: { complete: boolean; error?: string };
        cardExpiry: { complete: boolean; error?: string };
        cardCvc: { complete: boolean; error?: string };
    }>({
        cardNumber: { complete: false },
        cardExpiry: { complete: false },
        cardCvc: { complete: false },
    });

    const handleBack = async (e: React.MouseEvent<HTMLAnchorElement>) => {
        e.preventDefault();

        if (isNavigatingBack) return;

        setIsNavigatingBack(true);
        setError(null);

        try {
            if (checkout?.state === 'ArrangingPayment') {
                try {
                    const { transitionOrderToState } = await storefrontApiMutation(ctx)({
                        transitionOrderToState: [
                            { state: 'AddingItems' },
                            {
                                __typename: true,
                                '...on Order': ActiveOrderSelector,
                                '...on OrderStateTransitionError': {
                                    errorCode: true,
                                    message: true,
                                    fromState: true,
                                    toState: true,
                                    transitionError: true,
                                },
                            },
                        ],
                    });

                    if (!transitionOrderToState || transitionOrderToState.__typename !== 'Order') {
                        setError(t('paymentPage.errors.unableToReturn'));
                        setIsNavigatingBack(false);
                        return;
                    }
                } catch {
                    setError(t('paymentPage.errors.unableToReturn'));
                    setIsNavigatingBack(false);
                    return;
                }
            }

            push('/checkout');
        } catch {
            setError(t('paymentPage.errors.unableToReturn'));
            setIsNavigatingBack(false);
        }
    };

    const handlePay = async () => {
        if (!stripe || !elements || !clientSecret || loading) return;

        const cardNumberElement = elements.getElement(CardNumberElement);

        const errors: { cardNumber?: string; cardExpiry?: string; cardCvc?: string } = {};

        if (!cardStates.cardNumber.complete) {
            errors.cardNumber = t('paymentPage.errors.cardNumberIncomplete');
        }

        if (!cardStates.cardExpiry.complete) {
            errors.cardExpiry = t('paymentPage.errors.expiryIncomplete');
        }

        if (!cardStates.cardCvc.complete) {
            errors.cardCvc = t('paymentPage.errors.cvcIncomplete');
        }

        if (Object.keys(errors).length > 0) {
            setCardStates({
                cardNumber: { complete: cardStates.cardNumber.complete, error: errors.cardNumber },
                cardExpiry: { complete: cardStates.cardExpiry.complete, error: errors.cardExpiry },
                cardCvc: { complete: cardStates.cardCvc.complete, error: errors.cardCvc },
            });
            setLoading(false);
            return;
        }

        setLoading(true);
        setError(null);

        try {
            const confirmParams: Parameters<typeof stripe.confirmCardPayment>[1] = {
                payment_method: {
                    card: cardNumberElement!,
                    billing_details: {},
                },
            };

            const result = await stripe.confirmCardPayment(clientSecret, confirmParams);

            if (result.error) {
                if (result.error.code === 'payment_intent_unexpected_state') {
                    clearPaymentIntentCache();
                    setError(t('paymentPage.errors.sessionExpired'));
                    setLoading(false);
                    setTimeout(() => {
                        retryIntent();
                    }, 500);
                } else {
                    setError(result.error.message || t('paymentPage.errors.paymentFailed'));
                    setLoading(false);
                }
            } else if (result.paymentIntent?.status === 'succeeded') {
                const cacheKey = `${selectedMethod}-${ctx.channel}`;
                if (typeof window !== 'undefined') {
                    try {
                        const storageKey = `stripe_intent_${cacheKey}`;
                        window.localStorage.removeItem(storageKey);
                    } catch {
                        // Ignore storage errors
                    }
                }
                push(`/checkout/confirmation/${checkout.code}`);
            } else {
                setError(t('paymentPage.errors.processing'));
                setLoading(false);
            }
        } catch (e: unknown) {
            const errorMessage = e instanceof Error ? e.message : t('paymentPage.errors.processingFailed');
            setError(errorMessage);
            setLoading(false);
        }
    };

    const handleAlipayPayment = async () => {
        if (!stripe || !clientSecret || loading) return;

        setLoading(true);
        setError(null);

        try {
            const paymentIntent = await stripe.retrievePaymentIntent(clientSecret);

            if (paymentIntent.error) {
                clearPaymentIntentCache();
                setError(t('paymentPage.errors.sessionExpired'));
                setLoading(false);
                setTimeout(() => {
                    retryIntent();
                }, 500);
                return;
            }

            if (
                paymentIntent.paymentIntent?.status === 'succeeded' ||
                paymentIntent.paymentIntent?.status === 'requires_capture' ||
                (paymentIntent.paymentIntent?.status === 'requires_action' &&
                    paymentIntent.paymentIntent?.next_action?.type === 'redirect_to_url')
            ) {
                clearPaymentIntentCache();
                setError(t('paymentPage.errors.sessionExpired'));
                setLoading(false);
                setTimeout(() => {
                    retryIntent();
                }, 500);
                return;
            }

            const { error: pmError, paymentMethod } = await stripe.createPaymentMethod({
                type: 'alipay',
            });

            if (pmError || !paymentMethod) {
                setError(pmError?.message || t('paymentPage.errors.paymentFailed'));
                setLoading(false);
                return;
            }

            const { error: confirmError } = await stripe.confirmPayment({
                clientSecret,
                confirmParams: {
                    payment_method: paymentMethod.id,
                    return_url: `${window.location.origin}/checkout/confirmation/${checkout.code}`,
                },
                redirect: 'always',
            });

            if (confirmError) {
                if (confirmError.code === 'payment_intent_unexpected_state') {
                    clearPaymentIntentCache();
                    setError(t('paymentPage.errors.sessionExpired'));
                    setLoading(false);
                    setTimeout(() => {
                        retryIntent();
                    }, 500);
                } else {
                    setError(confirmError.message || t('paymentPage.errors.paymentFailed'));
                    setLoading(false);
                }
            }
        } catch (e: unknown) {
            const errorMessage = e instanceof Error ? e.message : t('paymentPage.errors.processingFailed');
            setError(errorMessage);
            setLoading(false);
        }
    };

    const handleWeChatPayPayment = async () => {
        if (!stripe || !clientSecret || loading) return;

        setLoading(true);
        setError(null);

        try {
            const paymentIntent = await stripe.retrievePaymentIntent(clientSecret);

            if (paymentIntent.error) {
                clearPaymentIntentCache();
                setError(t('paymentPage.errors.sessionExpired'));
                setLoading(false);
                setTimeout(() => {
                    retryIntent();
                }, 500);
                return;
            }

            if (
                paymentIntent.paymentIntent?.status === 'succeeded' ||
                paymentIntent.paymentIntent?.status === 'requires_capture' ||
                (paymentIntent.paymentIntent?.status === 'requires_action' &&
                    paymentIntent.paymentIntent?.next_action?.type === 'redirect_to_url')
            ) {
                clearPaymentIntentCache();
                setError(t('paymentPage.errors.sessionExpired'));
                setLoading(false);
                setTimeout(() => {
                    retryIntent();
                }, 500);
                return;
            }

            const { error: pmError, paymentMethod } = await stripe.createPaymentMethod({
                type: 'wechat_pay',
            });

            if (pmError || !paymentMethod) {
                setError(pmError?.message || t('paymentPage.errors.paymentFailed'));
                setLoading(false);
                return;
            }

            const { error: confirmError } = await stripe.confirmPayment({
                clientSecret,
                confirmParams: {
                    payment_method: paymentMethod.id,
                    return_url: `${window.location.origin}/checkout/confirmation/${checkout.code}`,
                    // @ts-ignore - payment_method_options is required by Stripe API for WeChat Pay
                    payment_method_options: {
                        wechat_pay: {
                            client: 'web',
                        },
                    },
                },
                redirect: 'always',
            });

            if (confirmError) {
                if (confirmError.code === 'payment_intent_unexpected_state') {
                    clearPaymentIntentCache();
                    setError(t('paymentPage.errors.sessionExpired'));
                    setLoading(false);
                    setTimeout(() => {
                        retryIntent();
                    }, 500);
                } else {
                    setError(confirmError.message || t('paymentPage.errors.paymentFailed'));
                    setLoading(false);
                }
            }
        } catch (e: unknown) {
            const errorMessage = e instanceof Error ? e.message : t('paymentPage.errors.processingFailed');
            setError(errorMessage);
            setLoading(false);
        }
    };

    const handlePayPalPayment = async () => {
        if (!braintreeToken || !checkout) return;

        setLoading(true);
        setError(null);

        try {
            const paypalMethod = eligiblePaymentMethods.find(
                m => m.code === 'paypal' || m.code === 'braintree' || m.code.startsWith('braintree'),
            );

            if (!paypalMethod) {
                throw new Error(t('paymentPage.errors.paypalNotFound'));
            }

            const braintree = await getBraintreeSDK();
            const client = await braintree.client.create({
                authorization: braintreeToken,
            });

            const paypal = await braintree.paypal.create({
                client: client,
            });

            const tokenizeResult = await paypal.tokenize({
                flow: 'checkout',
                amount: total.toFixed(2),
                currency: checkout.currencyCode || 'USD',
            });

            const paymentMetadata = {
                nonce: tokenizeResult.nonce,
                type: tokenizeResult.type,
                details: tokenizeResult.details,
            };

            const HOST = `${VENDURE_HOST}?languageCode=${ctx.locale === 'zh' ? 'zh_Hans' : ctx.locale}`;
            const response = await fetch(HOST, {
                method: 'POST',
                credentials: 'include',
                headers: {
                    'Content-Type': 'application/json',
                    'vendure-token': ctx.channel,
                },
                body: JSON.stringify({
                    query: `
                        mutation AddPaymentToOrder($input: PaymentInput!) {
                            addPaymentToOrder(input: $input) {
                                __typename
                                ... on Order {
                                    state
                                    code
                                }
                                ... on IneligiblePaymentMethodError {
                                    message
                                    errorCode
                                    eligibilityCheckerMessage
                                }
                                ... on NoActiveOrderError {
                                    message
                                    errorCode
                                }
                                ... on OrderPaymentStateError {
                                    message
                                    errorCode
                                }
                                ... on OrderStateTransitionError {
                                    message
                                    errorCode
                                    fromState
                                    toState
                                    transitionError
                                }
                                ... on PaymentDeclinedError {
                                    errorCode
                                    message
                                    paymentErrorMessage
                                }
                                ... on PaymentFailedError {
                                    errorCode
                                    message
                                    paymentErrorMessage
                                }
                            }
                        }
                    `,
                    variables: {
                        input: {
                            method: paypalMethod.code,
                            metadata: paymentMetadata,
                        },
                    },
                }),
            });

            const result = await response.json();

            if (result.errors) {
                throw new Error(result.errors[0]?.message || 'GraphQL error');
            }

            const addPaymentToOrder = result.data?.addPaymentToOrder;

            if (addPaymentToOrder.__typename === 'Order') {
                push(`/checkout/confirmation/${addPaymentToOrder.code}`);
            } else {
                const backendError = addPaymentToOrder?.message || addPaymentToOrder?.paymentErrorMessage || '';
                const errorLower = backendError.toLowerCase();

                if (
                    (errorLower.includes('closed') && errorLower.includes('popup')) ||
                    errorLower.includes('cancel') ||
                    errorLower.includes('user cancelled') ||
                    (errorLower.includes('authorization') && errorLower.includes('before'))
                ) {
                    setLoading(false);
                    return;
                }

                setError(t('paymentPage.errors.unableToComplete'));
                setLoading(false);
            }
        } catch (err: unknown) {
            if (err instanceof Error) {
                const errMsg = err.message.toLowerCase();
                if (
                    (errMsg.includes('closed') && errMsg.includes('popup')) ||
                    errMsg.includes('cancel') ||
                    errMsg.includes('user cancelled') ||
                    (errMsg.includes('authorization') && errMsg.includes('before'))
                ) {
                    setLoading(false);
                    return;
                }
            }

            setError(t('paymentPage.errors.unableToProcess'));
            setLoading(false);
        }
    };

    if (!selectedMethod) {
        return null;
    }

    return (
        <ContentContainer>
            <MainWrapper>
                <PaymentMethodsColumn column gap="2rem">
                    <TopNav>
                        <BackButton
                            href="/checkout"
                            onClick={handleBack}
                            style={{ cursor: isNavigatingBack ? 'wait' : 'pointer' }}>
                            <MoveLeft size={24} />
                            <TH2 size="2.5rem" weight={500}>
                                {isNavigatingBack ? t('paymentPage.returning') : t('paymentPage.finalizeOrder')}
                            </TH2>
                        </BackButton>
                        {error && <ErrorMessage style={{ marginTop: '0.5rem' }}>{error}</ErrorMessage>}
                        <CheckoutSteps />
                    </TopNav>

                    <Stack justifyBetween itemsCenter>
                        <TH2 size="2.5rem" weight={500}>
                            {t('paymentPage.secureCheckout')}
                        </TH2>
                    </Stack>

                    <Stack column gap="1rem">
                        <TP size="1.25rem" weight={500} style={{ marginBottom: '0.5rem' }}>
                            {t('paymentPage.selectPaymentMethod')}
                        </TP>
                        <MethodsGrid>
                            {eligiblePaymentMethods
                                .sort((a, b) => {
                                    const priorityOrder = [
                                        'stripe',
                                        'card',
                                        'paypal',
                                        'braintree',
                                        'stripe-wechatpay',
                                        'stripe-alipay',
                                    ];

                                    const getPriority = (code: string): number => {
                                        const index = priorityOrder.indexOf(code);
                                        return index === -1 ? 999 : index;
                                    };

                                    return getPriority(a.code) - getPriority(b.code);
                                })
                                .map((method: AvailablePaymentMethodsType) => {
                                    const Icon =
                                        method.code === 'stripe' || method.code === 'card' ? CreditCard : Wallet;
                                    const isSelected = selectedMethod === method.code;

                                    return (
                                        <MethodCard
                                            key={method.code}
                                            selected={isSelected}
                                            onClick={() => setSelectedMethod(method.code)}
                                            layout>
                                            <CardHeader>
                                                <IconWrapper selected={isSelected}>
                                                    <Icon size={24} />
                                                </IconWrapper>
                                                {isSelected && (
                                                    <CheckCircle
                                                        initial={{ scale: 0 }}
                                                        animate={{ scale: 1 }}
                                                        transition={{ type: 'spring', stiffness: 300, damping: 20 }}>
                                                        <Check size={12} color="white" />
                                                    </CheckCircle>
                                                )}
                                            </CardHeader>
                                            <MethodName selected={isSelected}>
                                                {method.code === 'stripe' || method.code === 'card'
                                                    ? t('paymentPage.creditCard')
                                                    : method.code === 'braintree' || method.code === 'paypal'
                                                      ? t('paymentPage.paypal')
                                                      : method.code === 'stripe-alipay'
                                                        ? t('paymentPage.alipay')
                                                        : method.code === 'stripe-wechatpay'
                                                          ? t('paymentPage.wechatpay')
                                                          : method.name}
                                            </MethodName>
                                            <MethodDesc>
                                                {method.code === 'stripe' || method.code === 'card'
                                                    ? t('paymentPage.paySecurely')
                                                    : method.code === 'braintree' || method.code === 'paypal'
                                                      ? t('paymentPage.fastSecureCheckout')
                                                      : method.code === 'stripe-alipay'
                                                        ? t('paymentPage.alipayDescription')
                                                        : method.code === 'stripe-wechatpay'
                                                          ? t('paymentPage.wechatpayDescription')
                                                          : method.description || t('paymentPage.securePayment')}
                                            </MethodDesc>
                                            <LogosRow>
                                                {(method.code === 'card' || method.code === 'stripe') && (
                                                    <>
                                                        <img
                                                            src="https://upload.wikimedia.org/wikipedia/commons/4/41/Visa_Logo.png"
                                                            alt="Visa"
                                                            style={{ height: '20px', objectFit: 'contain' }}
                                                        />
                                                        <img
                                                            src="https://upload.wikimedia.org/wikipedia/commons/2/2a/Mastercard-logo.svg"
                                                            alt="Mastercard"
                                                            style={{ height: '20px', objectFit: 'contain' }}
                                                        />
                                                        <img
                                                            src="https://upload.wikimedia.org/wikipedia/commons/f/fa/American_Express_logo_%282018%29.svg"
                                                            alt="American Express"
                                                            style={{ height: '20px', objectFit: 'contain' }}
                                                        />
                                                        <img
                                                            src="https://upload.wikimedia.org/wikipedia/commons/1/1b/UnionPay_logo.svg"
                                                            alt="UnionPay"
                                                            style={{ height: '20px', objectFit: 'contain' }}
                                                        />
                                                    </>
                                                )}
                                                {(method.code === 'paypal' || method.code === 'braintree') && (
                                                    <img
                                                        src="https://upload.wikimedia.org/wikipedia/commons/b/b5/PayPal.svg"
                                                        alt="PayPal"
                                                        style={{ height: '20px', objectFit: 'contain' }}
                                                    />
                                                )}
                                                {method.code === 'stripe-alipay' && (
                                                    <img
                                                        src="https://cdn.simpleicons.org/alipay/1677FF"
                                                        alt="Alipay"
                                                        style={{ height: '20px', objectFit: 'contain' }}
                                                    />
                                                )}
                                                {method.code === 'stripe-wechatpay' && (
                                                    <img
                                                        src="https://cdn.simpleicons.org/wechat/07C160"
                                                        alt="WeChat Pay"
                                                        style={{ height: '20px', objectFit: 'contain' }}
                                                    />
                                                )}
                                            </LogosRow>
                                        </MethodCard>
                                    );
                                })}
                        </MethodsGrid>
                    </Stack>

                    <PaymentFormArea>
                        <AnimatePresence mode="wait">
                            {(selectedMethod === 'stripe' || selectedMethod === 'card') && (
                                <FormPlaceholder
                                    key="card"
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -10 }}>
                                    {intentLoading && <PaymentSkeleton variant="stripe" />}

                                    {intentError && !intentLoading && (
                                        <ErrorContainer>
                                            <Stack gap="1rem" itemsCenter>
                                                <AlertCircle size={32} color="#dc2626" />
                                                <Stack column gap="0.5rem" itemsCenter>
                                                    <TP weight={600} size="1.25rem">
                                                        {t('paymentPage.paymentSetupFailed')}
                                                    </TP>
                                                    <TP color="subtitle" style={{ textAlign: 'center' }}>
                                                        {intentError}
                                                    </TP>
                                                </Stack>
                                            </Stack>
                                            <RetryButton onClick={retryIntent}>{t('paymentPage.tryAgain')}</RetryButton>
                                        </ErrorContainer>
                                    )}

                                    {!intentLoading && !intentError && clientSecret && (
                                        <>
                                            <Stack justifyBetween itemsCenter style={{ marginBottom: '-1rem' }}>
                                                <TP weight={600}>{t('paymentPage.cardDetails')}</TP>
                                                <Stack gap="0.5rem">
                                                    <img
                                                        src="https://upload.wikimedia.org/wikipedia/commons/4/41/Visa_Logo.png"
                                                        height="15"
                                                        alt="visa"
                                                    />
                                                    <img
                                                        src="https://upload.wikimedia.org/wikipedia/commons/2/2a/Mastercard-logo.svg"
                                                        height="15"
                                                        alt="mastercard"
                                                    />
                                                    <img
                                                        src="https://upload.wikimedia.org/wikipedia/commons/f/fa/American_Express_logo_%282018%29.svg"
                                                        height="15"
                                                        alt="american express"
                                                    />
                                                    <img
                                                        src="https://upload.wikimedia.org/wikipedia/commons/1/1b/UnionPay_logo.svg"
                                                        height="15"
                                                        alt="unionpay"
                                                    />
                                                </Stack>
                                            </Stack>
                                            <StyledInputMock error={!!cardStates.cardNumber.error}>
                                                <TP color="subtitle">{t('paymentPage.cardNumber')}</TP>
                                                <div className="fake-input">
                                                    <CardNumberElement
                                                        options={elementOptions}
                                                        onChange={e => {
                                                            setCardStates(prev => ({
                                                                ...prev,
                                                                cardNumber: {
                                                                    complete: e.complete,
                                                                    error: e.error?.message,
                                                                },
                                                            }));
                                                        }}
                                                    />
                                                </div>
                                                {cardStates.cardNumber.error && (
                                                    <FieldError>{cardStates.cardNumber.error}</FieldError>
                                                )}
                                            </StyledInputMock>
                                            <Stack gap="1rem">
                                                <StyledInputMock
                                                    style={{ flex: 1 }}
                                                    error={!!cardStates.cardExpiry.error}>
                                                    <TP color="subtitle">{t('paymentPage.expiry')}</TP>
                                                    <div className="fake-input">
                                                        <CardExpiryElement
                                                            options={elementOptions}
                                                            onChange={e => {
                                                                setCardStates(prev => ({
                                                                    ...prev,
                                                                    cardExpiry: {
                                                                        complete: e.complete,
                                                                        error: e.error?.message,
                                                                    },
                                                                }));
                                                            }}
                                                        />
                                                    </div>
                                                    {cardStates.cardExpiry.error && (
                                                        <FieldError>{cardStates.cardExpiry.error}</FieldError>
                                                    )}
                                                </StyledInputMock>
                                                <StyledInputMock style={{ flex: 1 }} error={!!cardStates.cardCvc.error}>
                                                    <TP color="subtitle">{t('paymentPage.cvc')}</TP>
                                                    <div className="fake-input">
                                                        <CardCvcElement
                                                            options={elementOptions}
                                                            onChange={e => {
                                                                setCardStates(prev => ({
                                                                    ...prev,
                                                                    cardCvc: {
                                                                        complete: e.complete,
                                                                        error: e.error?.message,
                                                                    },
                                                                }));
                                                            }}
                                                        />
                                                    </div>
                                                    {cardStates.cardCvc.error && (
                                                        <FieldError>{cardStates.cardCvc.error}</FieldError>
                                                    )}
                                                </StyledInputMock>
                                            </Stack>

                                            <Stack gap="0.5rem" itemsCenter>
                                                <CheckboxWrapper
                                                    onClick={() => setSaveCard(!saveCard)}
                                                    role="button"
                                                    tabIndex={0}
                                                    onKeyDown={e => {
                                                        if (e.key === 'Enter' || e.key === ' ') {
                                                            e.preventDefault();
                                                            setSaveCard(!saveCard);
                                                        }
                                                    }}>
                                                    <CheckboxInput
                                                        type="checkbox"
                                                        checked={saveCard}
                                                        onChange={() => setSaveCard(!saveCard)}
                                                        onClick={e => e.stopPropagation()}
                                                    />
                                                    {saveCard && (
                                                        <CheckIconWrapper>
                                                            <Check size={12} color="white" />
                                                        </CheckIconWrapper>
                                                    )}
                                                </CheckboxWrapper>
                                                <TP
                                                    size="0.75rem"
                                                    color="subtitle"
                                                    style={{ cursor: 'pointer' }}
                                                    onClick={() => setSaveCard(!saveCard)}>
                                                    {t('paymentPage.saveCard')}
                                                </TP>
                                            </Stack>

                                            {error && <ErrorMessage>{error}</ErrorMessage>}

                                            <PayButton
                                                onClick={handlePay}
                                                disabled={loading || !stripe || !clientSecret || intentLoading}>
                                                {loading
                                                    ? t('paymentPage.processing')
                                                    : `${t('paymentPage.pay')} $${total.toFixed(2)}`}
                                            </PayButton>

                                            <Stack
                                                justifyCenter
                                                gap="0.5rem"
                                                style={{ marginTop: '1rem', opacity: 0.6 }}>
                                                <Check size={14} />
                                                <TP size="0.75rem">{t('paymentPage.paymentsSecure')}</TP>
                                            </Stack>
                                        </>
                                    )}
                                </FormPlaceholder>
                            )}
                            {(selectedMethod === 'paypal' || selectedMethod === 'braintree') && (
                                <FormPlaceholder
                                    key="paypal"
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -10 }}>
                                    {braintreeLoading && <PaymentSkeleton variant="braintree" />}

                                    {braintreeError && !braintreeLoading && (
                                        <ErrorContainer>
                                            <Stack gap="1rem" itemsCenter>
                                                <AlertCircle size={32} color="#dc2626" />
                                                <Stack column gap="0.5rem" itemsCenter>
                                                    <TP weight={600} size="1.25rem">
                                                        {t('paymentPage.paymentSetupFailed')}
                                                    </TP>
                                                    <TP color="subtitle" style={{ textAlign: 'center' }}>
                                                        {braintreeError}
                                                    </TP>
                                                </Stack>
                                            </Stack>
                                            <RetryButton onClick={retryBraintree}>
                                                {t('paymentPage.tryAgain')}
                                            </RetryButton>
                                        </ErrorContainer>
                                    )}

                                    {!braintreeLoading && !braintreeError && braintreeToken && (
                                        <>
                                            <div
                                                style={{
                                                    padding: '2rem',
                                                    textAlign: 'center',
                                                    color: '#666',
                                                    background: '#f8f9fa',
                                                    borderRadius: '4px',
                                                }}>
                                                <img
                                                    src="https://upload.wikimedia.org/wikipedia/commons/b/b5/PayPal.svg"
                                                    height="30"
                                                    alt="PayPal"
                                                    style={{ marginBottom: '1rem' }}
                                                />
                                                <TP>{t('paymentPage.paypalRedirect')}</TP>
                                            </div>
                                            {error && <ErrorMessage>{error}</ErrorMessage>}
                                            <PayButton
                                                onClick={handlePayPalPayment}
                                                disabled={loading || !braintreeToken}>
                                                {loading
                                                    ? t('paymentPage.processing')
                                                    : t('paymentPage.continueToPaypal')}
                                            </PayButton>
                                        </>
                                    )}
                                </FormPlaceholder>
                            )}
                            {selectedMethod === 'stripe-alipay' && (
                                <FormPlaceholder
                                    key="alipay"
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -10 }}>
                                    {intentLoading && <PaymentSkeleton variant="stripe" />}

                                    {intentError && !intentLoading && (
                                        <ErrorContainer>
                                            <Stack gap="1rem" itemsCenter>
                                                <AlertCircle size={32} color="#dc2626" />
                                                <Stack column gap="0.5rem" itemsCenter>
                                                    <TP weight={600} size="1.25rem">
                                                        {t('paymentPage.paymentSetupFailed')}
                                                    </TP>
                                                    <TP color="subtitle" style={{ textAlign: 'center' }}>
                                                        {intentError}
                                                    </TP>
                                                </Stack>
                                            </Stack>
                                            <RetryButton onClick={retryIntent}>{t('paymentPage.tryAgain')}</RetryButton>
                                        </ErrorContainer>
                                    )}

                                    {!intentLoading && !intentError && clientSecret && (
                                        <>
                                            <div
                                                style={{
                                                    padding: '2rem',
                                                    textAlign: 'center',
                                                    color: '#666',
                                                    background: '#f8f9fa',
                                                    borderRadius: '4px',
                                                    marginBottom: '1rem',
                                                    border: '1px solid #e0e0e0',
                                                }}>
                                                <img
                                                    src="https://cdn.simpleicons.org/alipay/1677FF"
                                                    height="40"
                                                    alt="Alipay"
                                                    style={{ marginBottom: '1rem' }}
                                                />
                                                <TP size="1rem" weight={500} style={{ marginBottom: '0.5rem' }}>
                                                    {t('paymentPage.alipayRedirect')}
                                                </TP>
                                                <TP size="0.75rem" color="subtitle">
                                                    {t('paymentPage.alipayRedirectNote')}
                                                </TP>
                                            </div>
                                            {error && <ErrorMessage>{error}</ErrorMessage>}
                                            <PayButton
                                                onClick={handleAlipayPayment}
                                                disabled={loading || !stripe || !clientSecret || intentLoading}>
                                                {loading
                                                    ? t('paymentPage.processing')
                                                    : t('paymentPage.continueToAlipay')}
                                            </PayButton>
                                        </>
                                    )}
                                </FormPlaceholder>
                            )}
                            {selectedMethod === 'stripe-wechatpay' && (
                                <FormPlaceholder
                                    key="wechatpay"
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -10 }}>
                                    {intentLoading && <PaymentSkeleton variant="stripe" />}

                                    {intentError && !intentLoading && (
                                        <ErrorContainer>
                                            <Stack gap="1rem" itemsCenter>
                                                <AlertCircle size={32} color="#dc2626" />
                                                <Stack column gap="0.5rem" itemsCenter>
                                                    <TP weight={600} size="1.25rem">
                                                        {t('paymentPage.paymentSetupFailed')}
                                                    </TP>
                                                    <TP color="subtitle" style={{ textAlign: 'center' }}>
                                                        {intentError}
                                                    </TP>
                                                </Stack>
                                            </Stack>
                                            <RetryButton onClick={retryIntent}>{t('paymentPage.tryAgain')}</RetryButton>
                                        </ErrorContainer>
                                    )}

                                    {!intentLoading && !intentError && clientSecret && (
                                        <>
                                            <div
                                                style={{
                                                    padding: '2rem',
                                                    textAlign: 'center',
                                                    color: '#666',
                                                    background: '#f8f9fa',
                                                    borderRadius: '4px',
                                                    marginBottom: '1rem',
                                                    border: '1px solid #e0e0e0',
                                                }}>
                                                <img
                                                    src="https://cdn.simpleicons.org/wechat/07C160"
                                                    height="40"
                                                    alt="WeChat Pay"
                                                    style={{ marginBottom: '1rem' }}
                                                />
                                                <TP size="1rem" weight={500} style={{ marginBottom: '0.5rem' }}>
                                                    {t('paymentPage.wechatpayRedirect')}
                                                </TP>
                                                <TP size="0.75rem" color="subtitle">
                                                    {t('paymentPage.wechatpayRedirectNote')}
                                                </TP>
                                            </div>
                                            {error && <ErrorMessage>{error}</ErrorMessage>}
                                            <PayButton
                                                onClick={handleWeChatPayPayment}
                                                disabled={loading || !stripe || !clientSecret || intentLoading}>
                                                {loading
                                                    ? t('paymentPage.processing')
                                                    : t('paymentPage.continueToWechatpay')}
                                            </PayButton>
                                        </>
                                    )}
                                </FormPlaceholder>
                            )}
                            {selectedMethod !== 'stripe' &&
                                selectedMethod !== 'card' &&
                                selectedMethod !== 'paypal' &&
                                selectedMethod !== 'braintree' &&
                                selectedMethod !== 'stripe-alipay' &&
                                selectedMethod !== 'stripe-wechatpay' && (
                                    <FormPlaceholder
                                        key="other"
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -10 }}>
                                        <div
                                            style={{
                                                padding: '2rem',
                                                textAlign: 'center',
                                                color: '#666',
                                                background: '#f8f9fa',
                                                borderRadius: '4px',
                                            }}>
                                            <TP>
                                                {t('paymentPage.selectedPaymentMethod')} {selectedMethod}
                                            </TP>
                                            <TP size="0.75rem">{t('paymentPage.redirectToComplete')}</TP>
                                        </div>
                                        <PayButton disabled>
                                            {t('paymentPage.continue')} ({selectedMethod})
                                        </PayButton>
                                    </FormPlaceholder>
                                )}
                        </AnimatePresence>
                    </PaymentFormArea>
                </PaymentMethodsColumn>

                <SummaryColumn>
                    <SummaryCard column gap="2rem">
                        <TH2 size="2rem" weight={500}>
                            {t('orderSummary.title')}
                        </TH2>

                        <Stack column gap="1.5rem">
                            {checkout?.lines?.map((line: ActiveOrderType['lines'][number]) => (
                                <SummaryItem key={line.id} justifyBetween>
                                    <Stack gap="1rem">
                                        <ItemImage
                                            src={
                                                line.productVariant?.featuredAsset?.source ||
                                                line.featuredAsset?.preview ||
                                                ''
                                            }
                                            alt={line.productVariant?.name}
                                        />
                                        <Stack column justifyCenter>
                                            <TP weight={500}>{line.productVariant?.name}</TP>
                                            <TP size="0.75rem" color="subtitle">
                                                {t('orderSummary.quantity')}: {line.quantity}
                                            </TP>
                                        </Stack>
                                    </Stack>
                                    <TP weight={600}>${(line.linePriceWithTax / 100).toFixed(2)}</TP>
                                </SummaryItem>
                            ))}
                        </Stack>

                        <Divider />

                        <Stack column gap="1rem">
                            <Stack justifyBetween>
                                <TP>{t('orderSummary.subtotal')}</TP>
                                <TP>${subtotal.toFixed(2)}</TP>
                            </Stack>
                            <Stack justifyBetween>
                                <TP>{t('orderSummary.shipping')}</TP>
                                <TP>${shipping.toFixed(2)}</TP>
                            </Stack>
                        </Stack>

                        <Divider />

                        <Stack justifyBetween itemsCenter>
                            <TP size="1.5rem" weight={600}>
                                {t('orderSummary.total')}
                            </TP>
                            <TP size="1.5rem" weight={600}>
                                ${total.toFixed(2)}
                            </TP>
                        </Stack>
                    </SummaryCard>
                </SummaryColumn>
            </MainWrapper>
        </ContentContainer>
    );
};

const MainWrapper = styled(Stack)`
    padding-top: 2rem;
    align-items: flex-start;
    flex-direction: column;
    gap: 4rem;

    @media (min-width: ${({ theme }) => theme.breakpoints.lg}) {
        flex-direction: row;
        gap: 7rem;
        justify-content: center;
    }
`;

const PaymentMethodsColumn = styled(Stack)`
    flex: 1;
    width: 100%;
    max-width: 70rem;
`;

const TopNav = styled.div`
    display: flex;
    flex-direction: column;
    gap: 3rem;
    margin-bottom: 1rem;
`;

const BackButton = styled(Link)`
    display: flex;
    align-items: center;
    gap: 1rem;
    color: ${({ theme }) => theme.text.main};
    text-decoration: none;
    width: fit-content;
    padding: 0.5rem 0;

    &:hover {
        opacity: 0.7;
    }
`;

const SummaryColumn = styled.div`
    width: 100%;

    @media (min-width: ${({ theme }) => theme.breakpoints.lg}) {
        width: 50rem;
        min-width: 50rem;
        margin-top: 8rem;
    }
`;

const MethodsGrid = styled.div`
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 1.5rem;

    @media (max-width: ${({ theme }) => theme.breakpoints.md}) {
        grid-template-columns: 1fr;
    }
`;

const MethodCard = styled(motion.div)<{ selected: boolean }>`
    background: ${({ theme, selected }) => (selected ? theme.background.white : theme.background.ice)};
    border: 1px solid ${({ theme, selected }) => (selected ? theme.text.main : theme.gray(200))};
    padding: 2rem;
    cursor: pointer;
    transition: all 0.2s ease;
    height: 100%;
    display: flex;
    flex-direction: column;

    &:hover {
        background: ${({ theme }) => theme.background.white};
        border-color: ${({ theme, selected }) => (selected ? theme.text.main : theme.gray(400))};
    }
`;

const CardHeader = styled.div`
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 1.5rem;
`;

const IconWrapper = styled.div<{ selected: boolean }>`
    color: ${({ theme, selected }) => (selected ? theme.text.main : theme.text.inactive)};
`;

const CheckCircle = styled(motion.div)`
    background: ${({ theme }) => theme.text.main};
    border-radius: 50%;
    width: 24px;
    height: 24px;
    display: flex;
    align-items: center;
    justify-content: center;
`;

const MethodName = styled.h3<{ selected: boolean }>`
    font-size: 1.125rem;
    font-weight: 600;
    margin: 0 0 0.5rem 0;
    color: ${({ theme, selected }) => (selected ? theme.text.main : theme.text.main)};
    font-family: inherit;
`;

const MethodDesc = styled.p`
    font-size: 0.875rem;
    color: ${({ theme }) => theme.text.subtitle};
    margin: 0;
    line-height: 1.5;
`;

const LogosRow = styled.div`
    display: flex;
    gap: 0.5rem;
    margin-top: 0.5rem;
`;

const PaymentFormArea = styled.div`
    margin-top: 2rem;
`;

const FormPlaceholder = styled(motion.div)`
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
    background: ${({ theme }) => theme.background.white};
    padding: 2rem;
    border: 1px solid ${({ theme }) => theme.gray(200)};
`;

const StyledInputMock = styled.div<{ error?: boolean }>`
    border: 1px solid ${({ theme, error }) => (error ? '#dc2626' : theme.gray(200))};
    padding: 1rem;
    background: ${({ theme }) => theme.background.ice};
    position: relative;

    .fake-input {
        margin-top: 0.5rem;
        font-family: monospace;
        font-size: 1.1rem;
        color: ${({ theme }) => theme.text.main};
    }
`;

const FieldError = styled.div`
    color: #dc2626;
    font-size: 0.875rem;
    margin-top: 0.5rem;
    padding-top: 0.25rem;
`;

const CheckboxWrapper = styled.div`
    position: relative;
    width: 16px;
    height: 16px;
    border: 1px solid ${({ theme }) => theme.gray(400)};
    border-radius: 4px;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.2s ease;
    background: ${({ theme }) => theme.background.white};

    &:hover {
        border-color: ${({ theme }) => theme.text.main};
    }

    &:focus {
        outline: 2px solid ${({ theme }) => theme.text.main};
        outline-offset: 2px;
    }
`;

const CheckboxInput = styled.input`
    position: absolute;
    opacity: 0;
    width: 100%;
    height: 100%;
    margin: 0;
    cursor: pointer;
`;

const CheckIconWrapper = styled.div`
    position: absolute;
    width: 100%;
    height: 100%;
    background: ${({ theme }) => theme.text.main};
    border-radius: 4px;
    display: flex;
    align-items: center;
    justify-content: center;
`;

const PayButton = styled.button`
    width: 100%;
    background: ${({ theme }) => theme.button.back};
    color: ${({ theme }) => theme.button.front};
    border: none;
    padding: 1.25rem;
    font-size: 1.125rem;
    font-weight: 600;
    cursor: pointer;
    transition: opacity 0.2s;
    text-transform: uppercase;
    letter-spacing: 0.05em;

    &:hover {
        opacity: 0.9;
    }

    &:disabled {
        opacity: 0.5;
        cursor: not-allowed;
    }
`;

const ErrorContainer = styled.div`
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1.5rem;
    padding: 3rem 2rem;
    background: ${({ theme }) => theme.background.ice};
    border: 1px solid #fecaca;
    border-radius: 4px;
`;

const ErrorMessage = styled.div`
    color: #dc2626;
    background: #fee2e2;
    padding: 1rem;
    border-radius: 4px;
    border: 1px solid #fecaca;
    font-size: 0.875rem;
`;

const RetryButton = styled.button`
    background: ${({ theme }) => theme.button.back};
    color: ${({ theme }) => theme.button.front};
    border: none;
    padding: 0.75rem 2rem;
    font-size: 1rem;
    font-weight: 600;
    cursor: pointer;
    transition: opacity 0.2s;
    border-radius: 4px;

    &:hover {
        opacity: 0.9;
    }
`;

const SummaryCard = styled(Stack)`
    background: ${({ theme }) => theme.background.white};
    border: 1px solid ${({ theme }) => theme.gray(100)};
    padding: 3.25rem;
    height: fit-content;
`;

const SummaryItem = styled(Stack)`
    width: 100%;
`;

const ItemImage = styled.img`
    width: 80px;
    height: 80px;
    object-fit: cover;
    background: ${({ theme }) => theme.background.ice};
`;

const CheckoutSteps = () => {
    const { t, i18n } = useTranslation('checkout');
    const router = useRouter();

    const [language, setLanguage] = useState(i18n.language);

    useEffect(() => {
        const handleLanguageChange = (lng: string) => {
            setLanguage(lng);
        };

        i18n.on('languageChanged', handleLanguageChange);

        return () => {
            i18n.off('languageChanged', handleLanguageChange);
        };
    }, [i18n]);

    useEffect(() => {
        if (router.locale && router.locale !== language) {
            setLanguage(router.locale);
        }
    }, [router.locale, language]);

    return (
        <StepsContainer>
            <Step>
                <StepNumber className="completed">
                    <Check size={18} />
                </StepNumber>
                <StepLabel className="completed">{t('steps.cart', 'Cart')}</StepLabel>
            </Step>
            <StepLine className="completed" />
            <Step>
                <StepNumber className="completed">
                    <Check size={18} />
                </StepNumber>
                <StepLabel className="completed">{t('steps.shipping')}</StepLabel>
            </Step>
            <StepLine className="completed" />
            <Step>
                <StepNumber className="active">3</StepNumber>
                <StepLabel className="active">{t('steps.payment')}</StepLabel>
            </Step>
        </StepsContainer>
    );
};

const StepsContainer = styled.div`
    display: flex;
    align-items: center;
    width: 100%;
    margin-bottom: 2rem;
`;

const Step = styled.div`
    display: flex;
    align-items: center;
    gap: 1rem;
`;

const StepNumber = styled.div`
    width: 32px;
    height: 32px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 1rem;
    font-weight: 600;

    &.completed {
        background: ${({ theme }) => theme.text.main};
        color: ${({ theme }) => theme.background.white};
    }

    &.active {
        background: ${({ theme }) => theme.text.main};
        color: ${({ theme }) => theme.background.white};
    }

    &.inactive {
        background: ${({ theme }) => theme.gray(200)};
        color: ${({ theme }) => theme.text.subtitle};
    }
`;

const StepLabel = styled.span`
    font-size: 1rem;
    font-weight: 500;

    &.completed,
    &.active {
        color: ${({ theme }) => theme.text.main};
    }

    &.inactive {
        color: ${({ theme }) => theme.text.subtitle};
    }
`;

const StepLine = styled.div`
    flex: 1;
    height: 2px;
    background: ${({ theme }) => theme.gray(200)};
    margin: 0 1rem;

    &.completed {
        background: ${({ theme }) => theme.text.main};
    }
`;
