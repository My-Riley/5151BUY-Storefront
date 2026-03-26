import { SSRQuery } from '@/src/graphql/client';
import { ActiveOrderSelector, AvailablePaymentMethodsSelector } from '@/src/graphql/selectors';
import { makeServerSideProps } from '@/src/lib/getStatic';
import { redirectFromDefaultChannelSSR, prepareSSRRedirect } from '@/src/lib/redirect';
import { GetServerSidePropsContext } from 'next';

export const getServerSideProps = async (context: GetServerSidePropsContext) => {
    const r = await makeServerSideProps(['common', 'checkout'])(context);
    const translationRedirect = redirectFromDefaultChannelSSR(context);
    if (translationRedirect) return translationRedirect;
    const homePageRedirect = prepareSSRRedirect('/')(context);
    const api = SSRQuery(context);

    try {
        const [{ activeOrder: checkout }, { eligiblePaymentMethods }] = await Promise.all([
            api({ activeOrder: ActiveOrderSelector }),
            api({ eligiblePaymentMethods: AvailablePaymentMethodsSelector }),
        ]);

        if (!checkout || checkout.lines.length === 0) {
            throw new Error('No active order');
        }

        return {
            props: {
                ...r.props,
                ...r.context,
                checkout,
                eligiblePaymentMethods,
                stripeData: null,
                braintreeClientToken: null,
            },
        };
    } catch {
        return homePageRedirect;
    }
};
