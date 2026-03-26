import React from 'react';
import styled from '@emotion/styled';
import { Stack } from '@/src/components/atoms';
import { keyframes } from '@emotion/react';

interface PaymentSkeletonProps {
    variant?: 'stripe' | 'braintree' | 'default';
}

export const PaymentSkeleton: React.FC<PaymentSkeletonProps> = ({ variant = 'default' }) => {
    return (
        <Container column gap="1.5rem">
            {/* Payment method title skeleton */}
            <SkeletonBox width="40%" height="1.5rem" />

            {variant === 'stripe' && (
                <>
                    {/* Card number field */}
                    <SkeletonBox width="100%" height="3rem" />

                    {/* Expiry and CVC fields */}
                    <Stack gap="1rem">
                        <SkeletonBox width="48%" height="3rem" />
                        <SkeletonBox width="48%" height="3rem" />
                    </Stack>

                    {/* Save card checkbox */}
                    <Stack gap="0.5rem" itemsCenter>
                        <SkeletonBox width="1rem" height="1rem" />
                        <SkeletonBox width="30%" height="0.875rem" />
                    </Stack>
                </>
            )}

            {variant === 'braintree' && (
                <>
                    {/* Braintree drop-in container */}
                    <SkeletonBox width="100%" height="12rem" />
                </>
            )}

            {variant === 'default' && (
                <>
                    {/* Generic payment form */}
                    <SkeletonBox width="100%" height="8rem" />
                </>
            )}

            {/* Submit button skeleton */}
            <SkeletonBox width="100%" height="3.5rem" />

            {/* Security message skeleton */}
            <Stack justifyCenter gap="0.5rem">
                <SkeletonBox width="1rem" height="1rem" borderRadius="50%" />
                <SkeletonBox width="40%" height="0.75rem" />
            </Stack>
        </Container>
    );
};

const shimmer = keyframes`
    0% {
        background-position: -468px 0;
    }
    100% {
        background-position: 468px 0;
    }
`;

const Container = styled(Stack)`
    width: 100%;
    padding: 2rem;
    background: ${({ theme }) => theme.background.white};
    border: 1px solid ${({ theme }) => theme.gray(200)};
`;

const SkeletonBox = styled.div<{
    width?: string;
    height?: string;
    borderRadius?: string;
}>`
    width: ${({ width }) => width || '100%'};
    height: ${({ height }) => height || '1rem'};
    border-radius: ${({ borderRadius }) => borderRadius || '4px'};
    background: linear-gradient(
        to right,
        ${({ theme }) => theme.gray(100)} 0%,
        ${({ theme }) => theme.gray(200)} 20%,
        ${({ theme }) => theme.gray(100)} 40%,
        ${({ theme }) => theme.gray(100)} 100%
    );
    background-size: 800px 100%;
    animation: ${shimmer} 1.5s infinite linear;
`;
