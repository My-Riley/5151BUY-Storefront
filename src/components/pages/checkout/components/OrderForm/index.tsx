import React, { useEffect, useState } from 'react';

import { TH2, TP } from '@/src/components/atoms/TypoGraphy';
import { Stack } from '@/src/components/atoms/Stack';
import { Button } from '@/src/components/molecules/Button';

import { usePush } from '@/src/lib/redirect';

import { storefrontApiMutation, storefrontApiQuery } from '@/src/graphql/client';
import {
    CreateAddressType,
    ShippingMethodType,
    AvailableCountriesType,
    CreateCustomerType,
    ActiveOrderSelector,
    ActiveCustomerType,
    ShippingMethodsSelector,
} from '@/src/graphql/selectors';

import { useForm, SubmitHandler } from 'react-hook-form';
import { Trans, useTranslation } from 'next-i18next';
import styled from '@emotion/styled';
import { AnimatePresence, motion } from 'framer-motion';
import { zodResolver } from '@hookform/resolvers/zod';
import { Input, FormError, Banner, CountrySelect, CheckBox } from '@/src/components/forms';
import { DeliveryMethod } from '../DeliveryMethod';
import { useValidationSchema } from './useValidationSchema';
import { Link } from '@/src/components/atoms/Link';
import { useCheckout } from '@/src/state/checkout';
import { Info, MoveLeft } from 'lucide-react';
import { baseCountryFromLanguage } from '@/src/util/baseCountryFromLanguage';
import { OrderSummary } from '../OrderSummary';
import { useChannels } from '@/src/state/channels';
import { Tooltip } from '@/src/components/molecules/Tooltip';

type FormValues = CreateCustomerType & {
    deliveryMethod?: string;
    shippingDifferentThanBilling?: boolean;
    shipping: CreateAddressType;
    billing: CreateAddressType;
    // userNeedInvoice?: boolean;
    // NIP?: string;
    createAccount?: boolean;
    password?: string;
    confirmPassword?: string;
    terms?: boolean;
};

interface OrderFormProps {
    availableCountries?: AvailableCountriesType[];
    activeCustomer: ActiveCustomerType | null;
    shippingMethods: ShippingMethodType[] | null;
}

const isAddressesEqual = (a: object, b?: object) => {
    try {
        return JSON.stringify(a) === JSON.stringify(b ?? {});
    } catch (e) {
        return false;
    }
};

export const OrderForm: React.FC<OrderFormProps> = ({ availableCountries, activeCustomer, shippingMethods }) => {
    const ctx = useChannels();
    const { activeOrder, changeShippingMethod } = useCheckout();

    const { t } = useTranslation('checkout');
    const { t: tErrors } = useTranslation('common');
    const push = usePush();
    const schema = useValidationSchema();

    const errorRef = React.useRef<HTMLDivElement>(null);

    // State for dynamically fetched shipping methods
    const [dynamicShippingMethods, setDynamicShippingMethods] = useState<ShippingMethodType[] | null>(shippingMethods);
    const [isLoadingShippingMethods, setIsLoadingShippingMethods] = useState(false);

    const defaultShippingAddress = activeCustomer?.addresses?.find(address => address.defaultShippingAddress);
    const defaultBillingAddress = activeCustomer?.addresses?.find(address => address.defaultBillingAddress);

    const countryCode =
        defaultBillingAddress?.country.code ??
        defaultShippingAddress?.country.code ??
        availableCountries?.find(country => country.name === '')?.code ??
        baseCountryFromLanguage(ctx.locale);

    const {
        register,
        handleSubmit,
        setValue,
        setError,
        clearErrors,
        watch,
        setFocus,
        formState: { errors, isSubmitting },
    } = useForm<FormValues>({
        delayError: 100,
        defaultValues: {
            shippingDifferentThanBilling: defaultShippingAddress
                ? !isAddressesEqual(defaultShippingAddress, defaultBillingAddress)
                : false,
            billing: { countryCode },
            // NIP: defaultBillingAddress?.customFields?.NIP ?? '',
            // userNeedInvoice: defaultBillingAddress?.customFields?.NIP ? true : false,
        },
        values: activeCustomer
            ? {
                  createAccount: false,
                  emailAddress: activeCustomer.emailAddress,
                  firstName: activeCustomer.firstName,
                  lastName: activeCustomer.lastName,
                  phoneNumber: activeCustomer.phoneNumber,
                  //   NIP: defaultBillingAddress?.customFields?.NIP ?? '',
                  //   userNeedInvoice: defaultBillingAddress?.customFields?.NIP ? true : false,
                  shippingDifferentThanBilling: defaultShippingAddress
                      ? !isAddressesEqual(defaultShippingAddress, defaultBillingAddress)
                      : false,
                  shipping: {
                      ...defaultShippingAddress,
                      streetLine1: defaultShippingAddress?.streetLine1 ?? '',
                      countryCode,
                  },
                  billing: {
                      ...defaultBillingAddress,
                      streetLine1: defaultBillingAddress?.streetLine1 ?? '',
                      countryCode,
                  },
              }
            : undefined,
        resolver: zodResolver(schema),
    });

    // Listen for the key fields of the billing address
    const billingCountryCode = watch('billing.countryCode');
    const billingPostalCode = watch('billing.postalCode');
    const billingStreetLine1 = watch('billing.streetLine1');
    const billingCity = watch('billing.city');
    const shippingCountryCode = watch('shipping.countryCode');
    const shippingPostalCode = watch('shipping.postalCode');
    const shippingStreetLine1 = watch('shipping.streetLine1');
    const shippingCity = watch('shipping.city');
    const shippingDifferentThanBilling = watch('shippingDifferentThanBilling');

    // Determine whether the delivery method should be displayed
    // If shipping address is different, check shipping address fields; otherwise check billing address fields
    const shouldShowShipping = shippingDifferentThanBilling
        ? shippingCountryCode && shippingPostalCode && shippingStreetLine1 && shippingCity
        : billingCountryCode && billingPostalCode && billingStreetLine1 && billingCity;

    // Function to set address and fetch shipping methods
    const updateShippingMethods = async () => {
        try {
            setIsLoadingShippingMethods(true);

            // Get current form values
            const currentBilling = watch('billing');
            const currentShipping = watch('shipping');
            const isDifferentAddress = watch('shippingDifferentThanBilling');

            // Set shipping address to order to get accurate shipping methods
            // Use shipping address if different, otherwise use billing address
            const addressToUse = isDifferentAddress && currentShipping?.countryCode ? currentShipping : currentBilling;

            // Only set address if we have the required fields
            if (
                addressToUse?.countryCode &&
                addressToUse?.city &&
                addressToUse?.streetLine1 &&
                addressToUse?.postalCode
            ) {
                try {
                    // Prepare address with all required fields
                    const shippingAddress = {
                        fullName:
                            addressToUse.fullName ||
                            `${watch('firstName') || ''} ${watch('lastName') || ''}`.trim() ||
                            'Customer',
                        company: addressToUse.company || '',
                        streetLine1: addressToUse.streetLine1,
                        streetLine2: addressToUse.streetLine2 || '',
                        city: addressToUse.city,
                        province: addressToUse.province || '',
                        postalCode: addressToUse.postalCode,
                        countryCode: addressToUse.countryCode,
                        phoneNumber: addressToUse.phoneNumber || watch('phoneNumber') || '',
                        defaultBillingAddress: false,
                        defaultShippingAddress: false,
                    };

                    await storefrontApiMutation(ctx)({
                        setOrderShippingAddress: [
                            { input: shippingAddress },
                            {
                                __typename: true,
                                '...on Order': { id: true },
                                '...on NoActiveOrderError': { message: true, errorCode: true },
                            },
                        ],
                    });
                } catch (error) {
                    console.error('Error setting shipping address:', error);
                }
            }

            // Fetch eligible shipping methods
            const { eligibleShippingMethods } = await storefrontApiQuery(ctx)({
                eligibleShippingMethods: ShippingMethodsSelector,
            });
            setDynamicShippingMethods(eligibleShippingMethods ?? null);
        } catch (error) {
            console.error('Error fetching shipping methods:', error);
            setDynamicShippingMethods(null);
        } finally {
            setIsLoadingShippingMethods(false);
        }
    };

    // Fetch shipping methods when country or quantity changes
    useEffect(() => {
        // Only fetch if we have the required address information
        if (!shouldShowShipping) {
            setDynamicShippingMethods(null);
            return;
        }

        // Debounce the API call to avoid too many requests
        const timeoutId = setTimeout(() => {
            updateShippingMethods();
        }, 800);

        return () => clearTimeout(timeoutId);
    }, [
        billingCountryCode,
        billingPostalCode,
        billingCity,
        shippingCountryCode,
        shippingPostalCode,
        shippingCity,
        shippingDifferentThanBilling,
        activeOrder?.totalQuantity,
        shouldShowShipping,
    ]);

    const onSubmit: SubmitHandler<FormValues> = async ({
        emailAddress,
        firstName,
        lastName,
        deliveryMethod,
        billing,
        shipping,
        phoneNumber,
        // NIP,
        shippingDifferentThanBilling,
        createAccount,
        password,
    }) => {
        try {
            if (deliveryMethod && activeOrder?.shippingLines[0]?.shippingMethod.id !== deliveryMethod) {
                await changeShippingMethod(deliveryMethod);
            }

            const { nextOrderStates } = await storefrontApiQuery(ctx)({ nextOrderStates: true });

            if (!nextOrderStates.includes('ArrangingPayment')) {
                setError('root', { message: tErrors(`errors.backend.UNKNOWN_ERROR` as any) });
                return;
            }

            // Prepare validation promises
            const mutationPromises: Promise<any>[] = [];

            // 1. Billing Address
            mutationPromises.push(
                storefrontApiMutation(ctx)({
                    setOrderBillingAddress: [
                        {
                            input: {
                                ...billing,
                                defaultBillingAddress: false,
                                defaultShippingAddress: false,
                                // customFields: { NIP }
                            },
                        },
                        {
                            __typename: true,
                            '...on Order': { id: true },
                            '...on NoActiveOrderError': { message: true, errorCode: true },
                        },
                    ],
                }),
            );

            // 2. Shipping Address
            if (shippingDifferentThanBilling) {
                mutationPromises.push(
                    storefrontApiMutation(ctx)({
                        setOrderShippingAddress: [
                            { input: { ...shipping, defaultBillingAddress: false, defaultShippingAddress: false } },
                            {
                                __typename: true,
                                '...on Order': { id: true },
                                '...on NoActiveOrderError': { message: true, errorCode: true },
                            },
                        ],
                    }),
                );
            } else {
                mutationPromises.push(
                    storefrontApiMutation(ctx)({
                        setOrderShippingAddress: [
                            { input: { ...billing, defaultBillingAddress: false, defaultShippingAddress: false } },
                            {
                                __typename: true,
                                '...on Order': { id: true },
                                '...on NoActiveOrderError': { message: true, errorCode: true },
                            },
                        ],
                    }),
                );
            }

            // 3. Customer (if not logged in)
            if (!activeCustomer) {
                mutationPromises.push(
                    storefrontApiMutation(ctx)({
                        setCustomerForOrder: [
                            { input: { emailAddress, firstName, lastName, phoneNumber } },
                            {
                                __typename: true,
                                '...on Order': { id: true },
                                '...on AlreadyLoggedInError': { message: true, errorCode: true },
                                '...on EmailAddressConflictError': { message: true, errorCode: true },
                                '...on GuestCheckoutError': { message: true, errorCode: true },
                                '...on NoActiveOrderError': { message: true, errorCode: true },
                            },
                        ],
                    }),
                );
            }

            // Execute all redundant updates in parallel
            const results = await Promise.all(mutationPromises);

            // Check Binding Address Result
            const billingResult = results[0]?.setOrderBillingAddress;
            if (billingResult?.__typename !== 'Order') {
                setError('root', { message: tErrors(`errors.backend.${billingResult.errorCode}` as any) });
                return;
            }

            // Check Shipping Address Result
            const shippingResult = results[1]?.setOrderShippingAddress;
            if (shippingResult?.__typename === 'NoActiveOrderError') {
                setError('root', { message: tErrors(`errors.backend.NO_ACTIVE_ORDER_ERROR` as any) });
                return;
            }

            // Check Customer Result (if it was added)
            // If !activeCustomer, customer promise is at index 2
            if (!activeCustomer) {
                const customerResult = results[2]?.setCustomerForOrder;
                if (customerResult && customerResult.__typename !== 'Order') {
                    if (customerResult.__typename === 'EmailAddressConflictError') {
                        setError('emailAddress', {
                            message: tErrors(`errors.backend.${customerResult.errorCode}` as any),
                        });
                        setFocus('emailAddress');
                    } else {
                        setError('root', { message: tErrors(`errors.backend.${customerResult.errorCode}` as any) });
                    }
                    return;
                }
            }

            // 4. Transition State (Must be done after address/customer are set)
            const { transitionOrderToState } = await storefrontApiMutation(ctx)({
                transitionOrderToState: [
                    { state: 'ArrangingPayment' },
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
                setError('root', {
                    message: tErrors(
                        `errors.backend.${(transitionOrderToState as any)?.errorCode || 'UNKNOWN_ERROR'}` as any,
                    ),
                });
                return;
            }

            // 5. Create Account (Optional)
            if (!activeCustomer && createAccount && password) {
                try {
                    await storefrontApiMutation(ctx)({
                        registerCustomerAccount: [
                            { input: { emailAddress, firstName, lastName, phoneNumber, password } },
                            {
                                __typename: true,
                                '...on Success': { success: true },
                                '...on MissingPasswordError': {
                                    errorCode: true,
                                    message: true,
                                },
                                '...on NativeAuthStrategyError': {
                                    errorCode: true,
                                    message: true,
                                },
                                '...on PasswordValidationError': {
                                    errorCode: true,
                                    message: true,
                                    validationErrorMessage: true,
                                },
                            },
                        ],
                    });
                } catch (e) {
                    console.error('Account creation failed', e);
                }
            }

            // Redirect to payment page
            push('/checkout/payment');
        } catch (error) {
            console.error(error);
            setError('root', { message: tErrors(`errors.backend.UNKNOWN_ERROR` as any) });
        }
    };

    return activeOrder?.totalQuantity === 0 ? (
        <Stack w100 column>
            <Stack column gap="2rem">
                <TH2 size="2rem" weight={500}>
                    {t('orderForm.emptyCart')}
                </TH2>
                <EmptyCartDescription>
                    <Trans i18nKey="orderForm.emptyCartDescription" t={t} components={{ 1: <Link href="/"></Link> }} />
                </EmptyCartDescription>
            </Stack>
        </Stack>
    ) : (
        <Stack w100 column>
            <Banner ref={errorRef} clearErrors={() => clearErrors('root')} error={errors?.root} />
            <Form onSubmit={handleSubmit(onSubmit)} noValidate>
                <Container w100 gap="10rem">
                    <OrderSummary
                        shipping={
                            shouldShowShipping && dynamicShippingMethods && !isLoadingShippingMethods ? (
                                <DeliveryMethodWrapper>
                                    <DeliveryMethod
                                        selected={watch('deliveryMethod')}
                                        error={errors.deliveryMethod?.message}
                                        onChange={async id => {
                                            await changeShippingMethod(id);
                                            setValue('deliveryMethod', id);
                                            clearErrors('deliveryMethod');
                                        }}
                                        shippingMethods={dynamicShippingMethods}
                                        currencyCode={activeOrder?.currencyCode}
                                    />
                                </DeliveryMethodWrapper>
                            ) : shouldShowShipping && isLoadingShippingMethods ? (
                                <DeliveryMethodWrapper>
                                    <TP size="1.5rem" weight={400} color="subtitle">
                                        {t('orderForm.loadingShippingMethods')}
                                    </TP>
                                </DeliveryMethodWrapper>
                            ) : !shouldShowShipping ? (
                                <DeliveryMethodWrapper>
                                    <TP size="1.5rem" weight={400} color="subtitle">
                                        {shippingDifferentThanBilling
                                            ? t('orderForm.fillShippingInfo')
                                            : t('orderForm.fillBillingInfo')}
                                    </TP>
                                </DeliveryMethodWrapper>
                            ) : shouldShowShipping && !dynamicShippingMethods && !isLoadingShippingMethods ? (
                                <DeliveryMethodWrapper>
                                    <TP size="1.5rem" weight={400} color="subtitle">
                                        {t('orderForm.noShippingMethodsAvailable')}
                                    </TP>
                                </DeliveryMethodWrapper>
                            ) : null
                        }
                        footer={
                            <Stack column gap="2.5rem" justifyCenter itemsCenter>
                                <StyledButton loading={isSubmitting} type="submit">
                                    <TP color="contrast" upperCase>
                                        {t('orderForm.continueToPayment')}
                                    </TP>
                                </StyledButton>
                                <LinkButton href="/">{t('orderForm.continueShopping')}</LinkButton>
                            </Stack>
                        }
                    />
                    <Stack w100 column gap="2rem">
                        <Stack column gap="0.5rem">
                            {/* Customer Part */}
                            <Stack column gap="2rem">
                                <Stack gap="0.75rem" itemsCenter style={{ height: '2.6rem' }}>
                                    <AnimatePresence>
                                        {!isSubmitting ? (
                                            <BackButton href="/">
                                                <MoveLeft size={24} />
                                            </BackButton>
                                        ) : null}
                                    </AnimatePresence>
                                    <TH2 size="2rem" weight={500}>
                                        {t('orderForm.contactInfo')}
                                    </TH2>
                                </Stack>

                                <Stack w100 column gap="1.5rem">
                                    <Stack w100 gap="1.5rem">
                                        <Input
                                            {...register('firstName')}
                                            placeholder={t('orderForm.placeholders.firstName')}
                                            label={t('orderForm.firstName')}
                                            error={errors.firstName}
                                            required
                                        />
                                        <Input
                                            {...register('lastName')}
                                            placeholder={t('orderForm.placeholders.lastName')}
                                            label={t('orderForm.lastName')}
                                            error={errors.lastName}
                                            required
                                        />
                                    </Stack>
                                    <Stack w100 gap="1.5rem">
                                        <Input
                                            {...register('phoneNumber', {
                                                onChange: e => (e.target.value = e.target.value.replace(/[^0-9]/g, '')),
                                            })}
                                            placeholder={t('orderForm.placeholders.phoneNumber')}
                                            type="tel"
                                            label={t('orderForm.phone')}
                                            error={errors.phoneNumber}
                                        />
                                        <Input
                                            {...register('emailAddress')}
                                            placeholder={t('orderForm.placeholders.emailAddress')}
                                            label={t('orderForm.emailAddress')}
                                            error={errors.emailAddress}
                                            required
                                            disabled={activeCustomer?.id ? true : false}
                                        />
                                    </Stack>
                                </Stack>
                            </Stack>

                            {/* Shipping Part */}
                            <BillingWrapper column>
                                <TH2 size="2rem" weight={500} style={{ marginBottom: '1.75rem' }}>
                                    {t('orderForm.billingInfo')}
                                </TH2>
                                <Stack w100 column gap="1.5rem">
                                    <Stack w100 gap="1.5rem">
                                        <Input
                                            {...register('billing.fullName')}
                                            placeholder={t('orderForm.placeholders.fullName')}
                                            label={t('orderForm.fullName')}
                                            error={errors.billing?.fullName}
                                            required
                                        />
                                        <Input
                                            {...register('billing.city')}
                                            placeholder={t('orderForm.placeholders.city')}
                                            label={t('orderForm.city')}
                                            error={errors.billing?.city}
                                            required
                                        />
                                    </Stack>
                                    <Stack w100 gap="1.5rem">
                                        <Input
                                            {...register('billing.streetLine1')}
                                            placeholder={t('orderForm.placeholders.streetLine1')}
                                            label={t('orderForm.streetLine1')}
                                            error={errors.billing?.streetLine1}
                                            required
                                        />
                                        <Input
                                            {...register('billing.streetLine2')}
                                            placeholder={t('orderForm.placeholders.streetLine2')}
                                            label={t('orderForm.streetLine2')}
                                            error={errors.billing?.streetLine2}
                                        />
                                    </Stack>
                                    <Stack w100 gap="1.5rem">
                                        <Input
                                            {...register('billing.province')}
                                            placeholder={t('orderForm.placeholders.province')}
                                            label={t('orderForm.province')}
                                            error={errors.billing?.province}
                                            required
                                        />
                                        <Input
                                            {...register('billing.postalCode')}
                                            placeholder={t('orderForm.placeholders.postalCode')}
                                            label={t('orderForm.postalCode')}
                                            error={errors.billing?.postalCode}
                                            required
                                        />
                                    </Stack>
                                    <Stack w100 gap="1.5rem">
                                        <Input
                                            {...register('billing.company')}
                                            placeholder={t('orderForm.placeholders.company')}
                                            label={t('orderForm.company')}
                                            error={errors.billing?.company}
                                        />
                                        {availableCountries && (
                                            <CountrySelect
                                                {...register('billing.countryCode')}
                                                placeholder={t('orderForm.placeholders.countryCode')}
                                                label={t('orderForm.countryCode')}
                                                defaultValue={countryCode}
                                                options={availableCountries}
                                                error={errors.billing?.countryCode}
                                                required
                                            />
                                        )}
                                    </Stack>
                                </Stack>
                            </BillingWrapper>
                        </Stack>

                        <Stack justifyBetween itemsCenter>
                            {/* <CheckBox
                        {...register('userNeedInvoice', {
                            onChange: e => {
                                setValue('userNeedInvoice', e.target.checked);
                                setValue('NIP', '');
                            },
                        })}
                        label={t('orderForm.userNeedInvoice')}
                    /> */}
                            <CheckBox
                                {...register('shippingDifferentThanBilling')}
                                checked={watch('shippingDifferentThanBilling')}
                                label={t('orderForm.shippingDifferentThanBilling')}
                            />
                        </Stack>

                        {/* NIP */}
                        {/* <AnimatePresence>
                    {watch('userNeedInvoice') && (
                        <FVInputWrapper
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.2 }}>
                            <Input
                                {...register('NIP')}
                                label={t('orderForm.NIP')}
                                error={errors.NIP}
                                placeholder="NIP"
                                required
                            />
                        </FVInputWrapper>
                    )}
                </AnimatePresence> */}

                        {/* Billing Part */}
                        <AnimatePresence>
                            {watch('shippingDifferentThanBilling') && (
                                <ShippingWrapper
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    transition={{ duration: 0.2 }}>
                                    <TH2 size="2rem" weight={500} style={{ marginBottom: '1.75rem' }}>
                                        {t('orderForm.shippingInfo')}
                                    </TH2>
                                    <Stack column>
                                        <Stack w100 gap="1.75rem">
                                            <Input
                                                {...register('shipping.fullName')}
                                                label={t('orderForm.fullName')}
                                                error={errors.shipping?.fullName}
                                                required
                                            />
                                            <Input
                                                {...register('shipping.company')}
                                                label={t('orderForm.company')}
                                                error={errors.shipping?.company}
                                            />
                                        </Stack>
                                        <Stack w100 gap="1.75rem">
                                            <Input
                                                {...register('shipping.streetLine1')}
                                                label={t('orderForm.streetLine1')}
                                                error={errors.shipping?.province}
                                                required
                                            />
                                            <Input
                                                {...register('shipping.streetLine2')}
                                                label={t('orderForm.streetLine2')}
                                                error={errors.shipping?.postalCode}
                                                required
                                            />
                                        </Stack>
                                        <Stack w100 gap="1.75rem">
                                            <Input
                                                {...register('shipping.city')}
                                                label={t('orderForm.city')}
                                                error={errors.shipping?.city}
                                                required
                                            />
                                            {availableCountries && (
                                                <CountrySelect
                                                    {...register('shipping.countryCode')}
                                                    label={t('orderForm.countryCode')}
                                                    defaultValue={countryCode}
                                                    options={availableCountries}
                                                    error={errors.shipping?.countryCode}
                                                    required
                                                />
                                            )}
                                        </Stack>
                                        <Stack gap="1.75rem">
                                            <Input
                                                {...register('shipping.province')}
                                                label={t('orderForm.province')}
                                                error={errors.shipping?.province}
                                                required
                                            />
                                            <Input
                                                {...register('shipping.postalCode')}
                                                label={t('orderForm.postalCode')}
                                                error={errors.shipping?.postalCode}
                                                required
                                            />
                                        </Stack>
                                    </Stack>
                                </ShippingWrapper>
                            )}
                        </AnimatePresence>

                        {/* Create Account */}
                        {!activeCustomer?.id ? (
                            <Stack column gap="1.25rem">
                                <Stack itemsCenter gap="1rem">
                                    <CheckBox {...register('createAccount')} label={t('orderForm.createAccount')} />
                                    <Stack itemsCenter justifyCenter>
                                        <Tooltip text={t('orderForm.whatAccountGives')}>
                                            <Info size={12} />
                                        </Tooltip>
                                    </Stack>
                                </Stack>
                                {watch('createAccount') && (
                                    <CreateAccountWrapper
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        exit={{ opacity: 0 }}
                                        transition={{ duration: 0.2 }}>
                                        <Input
                                            {...register('password')}
                                            type="password"
                                            label={t('orderForm.password')}
                                            error={errors.password}
                                            required
                                        />
                                        <Input
                                            {...register('confirmPassword')}
                                            type="password"
                                            label={t('orderForm.confirmPassword')}
                                            error={errors.confirmPassword}
                                            required
                                        />
                                    </CreateAccountWrapper>
                                )}
                            </Stack>
                        ) : null}

                        {/* Submit */}
                        <Stack column justifyBetween gap="0.5rem">
                            <CheckBox
                                {...register('terms')}
                                // error={errors.terms}
                                label={
                                    <Trans
                                        i18nKey="orderForm.terms"
                                        t={t}
                                        components={{
                                            1: <Link style={{ zIndex: 2, position: 'relative' }} href="/checkout" />,
                                        }}
                                    />
                                }
                                required
                            />
                            <AnimatePresence>
                                {errors.terms?.message && (
                                    <FormError
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        exit={{ opacity: 0 }}
                                        transition={{ duration: 0.2 }}>
                                        {errors.terms?.message}
                                    </FormError>
                                )}
                            </AnimatePresence>
                        </Stack>
                    </Stack>
                </Container>
            </Form>
        </Stack>
    );
};

const Container = styled(Stack)`
    flex-direction: column-reverse;

    @media (min-width: ${({ theme }) => theme.breakpoints.lg}) {
        flex-direction: row-reverse;
    }
`;
const DeliveryMethodWrapper = styled(Stack)``;

const LinkButton = styled(Link)`
    width: 100%;
    text-align: center;
    color: ${p => p.theme.text.main};
    text-transform: uppercase;
    font-size: 1.5rem;
    font-weight: 600;
`;

const StyledButton = styled(Button)`
    width: 100%;
`;

const BackButton = styled(Link)`
    background-color: transparent;
    border: none;
    cursor: pointer;
    padding: 0;
    margin: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 3.2rem;
    height: 3.2rem;

    color: ${({ theme }) => theme.gray(1000)};
`;

const EmptyCartDescription = styled.div`
    font-size: 1.75rem;

    & > a {
        font-weight: 500;
        font-size: 1.75rem;
        color: ${p => p.theme.accent(800)};
        text-decoration: underline;
    }
`;

const BillingWrapper = styled(Stack)`
    margin-top: 1.75rem;
`;

const CreateAccountWrapper = styled(motion.div)`
    display: flex;
    gap: 1.25rem;
`;

const ShippingWrapper = styled(motion.div)`
    display: flex;
    flex-direction: column;
    gap: 1.75rem;
    margin-top: 1.75rem;
`;

// const FVInputWrapper = styled(motion.div)`
//     margin-top: 1.75rem;
//     position: relative;
// `;

const Form = styled.form`
    margin-top: 1.6rem;
`;
