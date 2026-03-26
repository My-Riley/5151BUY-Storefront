import { Stack, TP, Price } from '@/src/components';
import { ShippingLineType } from '@/src/graphql/selectors';
import { CurrencyCode } from '@/src/zeus';
import { PackageCheck } from 'lucide-react';
import { useTranslation } from 'next-i18next';
import React from 'react';

interface OrderShippingStatusProps {
    label: string;
    shipping?: ShippingLineType;
    currencyCode: CurrencyCode;
    fulfillments?: {
        method: string;
        trackingCode?: string;
        state: string;
    }[];
}

export const OrderShippingStatus: React.FC<OrderShippingStatusProps> = ({
    currencyCode,
    shipping,
    label,
    fulfillments,
}) => {
    const { t } = useTranslation('customer');
    if (!shipping) return null;
    return (
        <Stack column gap="0.5rem">
            <Stack gap="0.25rem" itemsCenter>
                <PackageCheck size={'1.6rem'} />
                <TP size="1.25rem" weight={500}>
                    {label}
                </TP>
            </Stack>
            <Stack itemsCenter>
                <Price currencyCode={currencyCode} price={shipping?.priceWithTax} />
                <TP>&nbsp;- {shipping?.shippingMethod.name}</TP>
            </Stack>
            {fulfillments?.map((f, i) => (
                <Stack key={i} column gap="0.25rem" style={{ marginTop: '0.5rem', paddingLeft: '1.85rem' }}>
                    <Stack gap="0.5rem">
                        <TP weight={500}>{t('orderPage.fulfillmentMethod')}:</TP>
                        <TP>{f.method}</TP>
                    </Stack>
                    <Stack gap="0.5rem">
                        <TP weight={500}>{t('orderPage.trackingCode')}:</TP>
                        <TP>{f.trackingCode}</TP>
                    </Stack>
                </Stack>
            ))}
        </Stack>
    );
};
