import React from 'react';
import { InferGetServerSidePropsType } from 'next';

import { OrderPayment } from '../components/OrderPayment';
import { CheckoutLayout } from '@/src/layouts';
import { useTranslation } from 'next-i18next';
import { getServerSideProps } from './props';
import styled from '@emotion/styled';
import { ContentContainer } from '@/src/components/atoms';

export const PaymentPage: React.FC<InferGetServerSidePropsType<typeof getServerSideProps>> = props => {
    const { t } = useTranslation('checkout');

    return (
        <CheckoutLayout pageTitle={`${t('seoTitles.payment')}`}>
            <Content>
                <OrderPayment checkout={props.checkout} eligiblePaymentMethods={props.eligiblePaymentMethods} />
            </Content>
        </CheckoutLayout>
    );
};

const Content = styled(ContentContainer)`
    position: relative;
    width: 1280px;
    padding: 0;

    @media (max-width: 1560px) {
        width: 1440px;
        padding: 0 4rem;
    }
`;
