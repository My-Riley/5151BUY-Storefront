import { SSRQuery } from '@/src/graphql/client';
import {
    ActiveCustomerSelector,
    ActiveOrderSelector,
    AvailableCountriesSelector,
    ShippingMethodsSelector,
    ProductSearchSelector,
} from '@/src/graphql/selectors';
import { SortOrder } from '@/src/zeus';
import { makeServerSideProps } from '@/src/lib/getStatic';
import { redirectFromDefaultChannelSSR, prepareSSRRedirect } from '@/src/lib/redirect';
import { GetServerSidePropsContext } from 'next';

export const getServerSideProps = async (context: GetServerSidePropsContext) => {
    const r = await makeServerSideProps(['common', 'checkout'])(context);
    const translationRedirect = redirectFromDefaultChannelSSR(context);
    if (translationRedirect) return translationRedirect;

    const homePageRedirect = prepareSSRRedirect('/')(context);
    const paymentRedirect = prepareSSRRedirect('/checkout/payment')(context);
    const api = SSRQuery(context);

    try {
        const [
            { activeOrder: checkout },
            { availableCountries },
            { activeCustomer },
            { eligibleShippingMethods },
            alsoBoughtProductsSearch,
        ] = await Promise.all([
            api({ activeOrder: ActiveOrderSelector }),
            api({ availableCountries: AvailableCountriesSelector }),
            api({ activeCustomer: ActiveCustomerSelector }),
            api({ eligibleShippingMethods: ShippingMethodsSelector }),
            api({
                search: [
                    {
                        input: {
                            collectionSlug: 'all',
                            groupByProduct: true,
                            take: 8,
                            sort: { price: SortOrder.DESC },
                        },
                    },
                    { items: ProductSearchSelector, totalItems: true },
                ],
            }),
        ]);

        // Transform Search API results to compatible format
        const alsoBoughtProducts = {
            productVariants: {
                totalItems: alsoBoughtProductsSearch.search.totalItems,
                items: alsoBoughtProductsSearch.search.items.map((searchItem: any) => ({
                    id: searchItem.productVariantId,
                    name: searchItem.productName || searchItem.productVariantName,
                    currencyCode: searchItem.currencyCode,
                    priceWithTax: searchItem.priceWithTax?.value || searchItem.priceWithTax?.min || 0,
                    featuredAsset: searchItem.productVariantAsset || searchItem.productAsset,
                    product: {
                        slug: searchItem.slug,
                        featuredAsset: searchItem.productAsset,
                        collections: [],
                    },
                })),
            },
        };

        if (checkout?.state === 'ArrangingPayment') {
            return paymentRedirect;
        }

        if (!checkout || checkout.lines.length === 0) {
            return homePageRedirect;
        }

        const returnedStuff = {
            ...r.props,
            ...r.context,
            availableCountries,
            checkout,
            alsoBoughtProducts: alsoBoughtProducts?.productVariants.items ?? null,
            activeCustomer: activeCustomer ?? null,
            eligibleShippingMethods: eligibleShippingMethods ?? null,
        };

        return { props: returnedStuff };
    } catch (e) {
        return homePageRedirect;
    }
};
