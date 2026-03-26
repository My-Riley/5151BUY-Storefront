'use client';

import { useEffect } from 'react';
import styled from '@emotion/styled';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'next-i18next';
import { storefrontApiMutation } from '@/src/graphql/client';
import { useChannels } from '@/src/state/channels';
import { usePush } from '@/src/lib/redirect';
import { Input, Banner } from '@/src/components/forms';
import { Button } from '@/src/components/molecules/Button';
import { Stack } from '@/src/components/atoms/Stack';
import { TP } from '@/src/components/atoms/TypoGraphy';

interface SetPasswordModalProps {
    isOpen: boolean;
    onClose: () => void;
    onPasswordSet: () => void;
    verificationToken?: string;
    newUserEmail?: string;
    newUserGoogleId?: string;
    userId?: string; // Add userId prop for Google users
}

type FormValues = {
    password: string;
    confirmPassword: string;
};

export const SetPasswordModal: React.FC<SetPasswordModalProps> = ({
    isOpen,
    onClose,
    onPasswordSet,
    verificationToken,
    newUserEmail,
    newUserGoogleId: _newUserGoogleId,
    userId: _userId,
}) => {
    const ctx = useChannels();
    const push = usePush();
    const { t } = useTranslation('customer');
    const { t: tErrors } = useTranslation('common');

    const schema = z
        .object({
            password: z
                .string()
                .min(8, tErrors('errors.password.minLength'))
                .max(25, tErrors('errors.password.maxLength')),
            confirmPassword: z
                .string()
                .min(8, tErrors('errors.password.minLength'))
                .max(25, tErrors('errors.password.maxLength')),
        })
        .refine(data => data.password === data.confirmPassword, {
            message: tErrors('errors.confirmPassword.mustMatch'),
            path: ['confirmPassword'],
        });

    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
        setError,
        clearErrors,
    } = useForm<FormValues>({
        resolver: zodResolver(schema),
    });

    // Prevent body scroll when modal is open
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'unset';
        }

        return () => {
            document.body.style.overflow = 'unset';
        };
    }, [isOpen]);

    const onSubmit = async (data: FormValues) => {
        try {
            // Case 1: If we have a verification token, use it to verify the account and set the password
            if (verificationToken) {
                const { verifyCustomerAccount } = await storefrontApiMutation(ctx)({
                    verifyCustomerAccount: [
                        { token: verificationToken, password: data.password },
                        {
                            __typename: true,
                            '...on CurrentUser': { id: true },
                            '...on VerificationTokenInvalidError': {
                                errorCode: true,
                                message: true,
                            },
                            '...on VerificationTokenExpiredError': {
                                errorCode: true,
                                message: true,
                            },
                            '...on MissingPasswordError': {
                                errorCode: true,
                                message: true,
                            },
                            '...on PasswordValidationError': {
                                errorCode: true,
                                message: true,
                                validationErrorMessage: true,
                            },
                            '...on PasswordAlreadySetError': {
                                errorCode: true,
                                message: true,
                            },
                            '...on NativeAuthStrategyError': {
                                errorCode: true,
                                message: true,
                            },
                        },
                    ],
                });

                if (verifyCustomerAccount.__typename === 'CurrentUser') {
                    // Successfully verified and set password, now authenticate the user
                    onPasswordSet();
                    onClose();
                    push('/customer/manage');
                    return;
                } else {
                    console.error('Verify customer account failed:', verifyCustomerAccount);
                    setError('root', {
                        message: tErrors('errors.backend.UNKNOWN_ERROR'),
                    });
                    return;
                }
            }

            // Case 2: Google user setting password
            // The user is already logged in via Google authentication
            // We use the custom setPasswordForGoogleUser mutation
            if (newUserEmail) {
                try {
                    // Use the custom mutation to set password for Google users
                    // @ts-ignore - setPasswordForGoogleUser is added by GoogleAuthPlugin
                    const { setPasswordForGoogleUser } = await storefrontApiMutation(ctx)({
                        setPasswordForGoogleUser: [
                            {
                                password: data.password,
                            },
                            true,
                        ],
                    } as any);

                    if (setPasswordForGoogleUser) {
                        // Successfully set password
                        onPasswordSet();
                        onClose();
                        // User is already logged in via Google, just redirect
                        push('/customer/manage');
                        return;
                    } else {
                        setError('root', {
                            message: tErrors('errors.backend.UNKNOWN_ERROR'),
                        });
                        return;
                    }
                } catch (error) {
                    console.error('Error setting password for Google user:', error);
                    setError('root', {
                        message: tErrors('errors.backend.UNKNOWN_ERROR'),
                    });
                    return;
                }
            }
        } catch (error: unknown) {
            console.error('Error setting password:', error instanceof Error ? error.message : error);
            setError('root', {
                message: error instanceof Error ? error.message : tErrors('errors.backend.UNKNOWN_ERROR'),
            });
        }
    };

    if (!isOpen) return null;

    return (
        <ModalOverlay onClick={onClose}>
            <ModalContent onClick={e => e.stopPropagation()}>
                <CloseButton onClick={onClose}>×</CloseButton>
                <ModalContainer>
                    <Stack column gap="1.5rem">
                        <TP size="1.5rem" weight={600}>
                            {t('setPasswordTitle')}
                        </TP>
                        <TP>
                            {newUserEmail
                                ? `${t('setPasswordInstruction')} ${newUserEmail}`
                                : t('setPasswordInstruction')}
                        </TP>

                        <Form onSubmit={handleSubmit(onSubmit)}>
                            <Stack column gap="1.25rem">
                                <Banner error={errors.root} clearErrors={() => clearErrors('root')} />

                                <Input
                                    label={t('newPassword')}
                                    type="password"
                                    error={errors.password}
                                    {...register('password')}
                                />

                                <Input
                                    label={t('confirmNewPassword')}
                                    type="password"
                                    error={errors.confirmPassword}
                                    {...register('confirmPassword')}
                                />

                                <Button loading={isSubmitting} type="submit">
                                    {t('setPassword')}
                                </Button>
                            </Stack>
                        </Form>
                    </Stack>
                </ModalContainer>
            </ModalContent>
        </ModalOverlay>
    );
};

const ModalOverlay = styled.div`
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background-color: rgba(0, 0, 0, 0.5);
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 1000;
    padding: 1rem;
`;

const ModalContent = styled.div`
    background: white;
    border-radius: 8px;
    box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
    position: relative;
    max-width: 100%;
    max-height: 100%;
    overflow-y: auto;
`;

const CloseButton = styled.button`
    position: absolute;
    top: 1rem;
    right: 1rem;
    background: none;
    border: none;
    font-size: 1.5rem;
    cursor: pointer;
    color: #666;
    width: 30px;
    height: 0;
    display: flex;
    align-items: center;
    justify-content: center;

    &:hover {
        color: #333;
    }
`;

const ModalContainer = styled.div`
    width: 100%;
    max-width: 28rem;
    padding: 2rem;
`;

const Form = styled.form`
    width: 100%;
`;
