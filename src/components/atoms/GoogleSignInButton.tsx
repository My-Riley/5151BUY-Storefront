'use client';

import { useEffect } from 'react';
import { useChannels } from '@/src/state/channels';
import { useCart } from '@/src/state/cart';
import { usePush } from '@/src/lib/redirect';
import styled from '@emotion/styled';
import { storefrontApiMutation } from '@/src/graphql/client';
import { useTranslation } from 'next-i18next';

interface GoogleSignInButtonProps {
    onFirstTimeLogin?: (email: string, googleId: string) => void;
}

export const GoogleSignInButton: React.FC<GoogleSignInButtonProps> = ({ onFirstTimeLogin }) => {
    const ctx = useChannels();
    const { fetchActiveOrder } = useCart();
    const push = usePush();
    const { t } = useTranslation('customer');

    // Get Google Client ID from environment variables
    const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    const REDIRECT_URI = typeof window !== 'undefined' ? `${window.location.origin}/customer/sign-in/` : '';

    // Handle Google OAuth2 flow with full window redirect
    const handleGoogleSignIn = () => {
        if (!GOOGLE_CLIENT_ID) {
            console.error('Google Client ID is not configured');
            return;
        }

        // Generate a random state for security
        const state = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);

        // Store state in sessionStorage for verification later
        if (typeof window !== 'undefined') {
            sessionStorage.setItem('google_oauth_state', state);

            // Construct the Google OAuth URL
            const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
            authUrl.searchParams.append('client_id', GOOGLE_CLIENT_ID);
            authUrl.searchParams.append('redirect_uri', REDIRECT_URI);
            authUrl.searchParams.append('response_type', 'id_token');
            authUrl.searchParams.append('scope', 'openid email profile');
            authUrl.searchParams.append('state', state);
            authUrl.searchParams.append('nonce', Math.random().toString(36).substring(2, 15));

            // Redirect to Google OAuth in the same window (no popup)
            window.location.href = authUrl.toString();
        }
    };

    // Check for OAuth callback on component mount
    useEffect(() => {
        if (typeof window === 'undefined') return;

        // Check for hash parameters (Google returns id_token in the hash)
        if (window.location.hash) {
            const hashParams = new URLSearchParams(window.location.hash.substring(1));
            const idToken = hashParams.get('id_token');
            const state = hashParams.get('state');
            const error = hashParams.get('error');

            // Clear hash to avoid reprocessing on refresh
            if (idToken || error) {
                history.replaceState(null, '', window.location.pathname + window.location.search);
            }

            if (error) {
                console.error('Google OAuth error:', error);
                return;
            }

            if (idToken && state) {
                // Verify state to prevent CSRF attacks
                const storedState = sessionStorage.getItem('google_oauth_state');
                sessionStorage.removeItem('google_oauth_state');

                if (state !== storedState) {
                    console.error('Invalid OAuth state');
                    return;
                }

                // Authenticate with Vendure using the ID token
                authenticateWithVendure(idToken);
            }
        }
    }, []);

    // Authenticate with Vendure using the Google ID token
    const authenticateWithVendure = async (idToken: string) => {
        try {
            // Call the authenticate mutation with the Google token
            const { authenticate } = await storefrontApiMutation(ctx)({
                authenticate: [
                    {
                        input: {
                            // @ts-ignore - google field is added by the GoogleAuthPlugin but not in the generated types
                            google: {
                                token: idToken,
                            },
                        },
                    },
                    {
                        __typename: true,
                        '...on CurrentUser': {
                            id: true,
                            identifier: true,
                            // @ts-ignore - hasPassword field is added by the GoogleAuthPlugin
                            hasPassword: true,
                        },
                        '...on InvalidCredentialsError': {
                            errorCode: true,
                            message: true,
                        },
                        '...on NotVerifiedError': {
                            errorCode: true,
                            message: true,
                        },
                    },
                ],
            });

            if (authenticate.__typename === 'CurrentUser') {
                // Successfully authenticated with Google
                // Now check if the user needs to set a password
                // We'll do this by trying to get the active customer
                const payload = JSON.parse(atob(idToken.split('.')[1]));

                // Check if this is a first-time login by attempting to query the customer
                // If the customer was just created, they won't have a password set
                // We can infer this from the fact that they just logged in with Google

                // For now, we'll show the password modal for all Google logins
                // The modal will handle the case where password is already set
                await fetchActiveOrder();

                // Extract email from token for password setting
                // @ts-ignore - hasPassword field is added by the GoogleAuthPlugin
                if (!authenticate.hasPassword) {
                    onFirstTimeLogin?.(payload.email, payload.sub);
                } else {
                    // User has password, just redirect
                    push('/customer/manage');
                }
            } else if (
                authenticate.__typename === 'InvalidCredentialsError' ||
                authenticate.__typename === 'NotVerifiedError'
            ) {
                // This shouldn't happen with the new backend logic, but handle it anyway
                console.error('Google authentication returned error:', authenticate);
            } else {
                console.error('Google authentication failed:', authenticate);
            }
        } catch (error) {
            console.error('Error during Google authentication:', error);
        }
    };

    return (
        <>
            <GoogleSignInContainer>
                <GoogleButtonWrapper>
                    <GoogleSignInButtonStyled onClick={handleGoogleSignIn}>
                        <GoogleIcon>
                            <svg width="18" height="18" xmlns="http://www.w3.org/2000/svg">
                                <g fill="#000" fillRule="evenodd">
                                    <path
                                        d="M9 3.48c1.69 0 2.83.73 3.48 1.34l2.54-2.48C13.46.89 11.43 0 9 0 5.48 0 2.44 2.02.96 4.96l2.91 2.26C4.6 5.05 6.62 3.48 9 3.48z"
                                        fill="#EA4335"
                                    />
                                    <path
                                        d="M17.64 9.2c0-.74-.06-1.28-.19-1.84H9v3.34h4.96c-.1.83-.64 2.08-1.84 2.92l2.84 2.2c1.7-1.57 2.68-3.88 2.68-6.62z"
                                        fill="#4285F4"
                                    />
                                    <path
                                        d="M3.88 10.78A5.54 5.54 0 0 1 3.58 9c0-.62.11-1.22.29-1.78L.96 4.96A9.008 9.008 0 0 0 0 9c0 1.45.35 2.82.96 4.04l2.92-2.26z"
                                        fill="#FBBC05"
                                    />
                                    <path
                                        d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.84-2.2c-.76.53-1.78.9-3.12.9-2.38 0-4.4-1.57-5.12-3.74L.97 13.04C2.45 15.98 5.48 18 9 18z"
                                        fill="#34A853"
                                    />
                                    <path d="M0 0h18v18H0z" fill="none" />
                                </g>
                            </svg>
                        </GoogleIcon>
                        <span>{t('signInWithGoogle')}</span>
                    </GoogleSignInButtonStyled>
                </GoogleButtonWrapper>
            </GoogleSignInContainer>
        </>
    );
};

const GoogleButtonWrapper = styled.div`
    width: 100%;
    min-width: 27.5rem;
    max-width: 27.5rem;
`;

const GoogleSignInContainer = styled.div`
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 1rem;
    align-items: center;
`;

const GoogleSignInButtonStyled = styled.button`
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    padding: 0.7rem 1rem;
    border: 1px solid #dadce0;
    border-radius: 4px;
    background: white;
    color: #3c4043;
    font-size: 14px;
    font-weight: 500;
    cursor: pointer;
    transition: box-shadow 0.3s ease;

    &:hover {
        box-shadow:
            0 1px 2px 0 rgba(60, 64, 67, 0.3),
            0 1px 3px 1px rgba(60, 64, 67, 0.15);
    }
`;

const GoogleIcon = styled.div`
    margin-right: 12px;
    padding-top: 5px;
`;
