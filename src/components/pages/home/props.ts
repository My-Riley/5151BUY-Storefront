import { SSGQuery } from '@/src/graphql/client';
import { ProductSearchSelector } from '@/src/graphql/selectors';
import { getCollections, getRootCollections, getActivePromotionalBanners } from '@/src/graphql/sharedQueries';
import { ContextModel, makeStaticProps } from '@/src/lib/getStatic';
import { arrayToTree } from '@/src/util/arrayToTree';
import { SortOrder } from '@/src/zeus';

export const getStaticProps = async (ctx: ContextModel) => {
    const r = await makeStaticProps(['common', 'homepage'])(ctx);
    const api = SSGQuery(r.context);

    const products = await api({
        search: [
            { input: { take: 4, groupByProduct: true, sort: { price: SortOrder.ASC } } },
            { items: ProductSearchSelector },
        ],
    });

    const rootCollections = await getRootCollections(r.context);
    const filteredCollections = rootCollections.filter(
        collection => collection.slug !== 'all' && collection.name?.toLowerCase() !== 'all',
    );

    // Implement specific sorting logic: swap adjacent odd and even positions
    const reorderCollections = (collections: any[]) => {
        const reordered = [...collections];
        for (let i = 0; i < reordered.length - 1; i += 2) {
            [reordered[i], reordered[i + 1]] = [reordered[i + 1], reordered[i]];
        }
        return reordered;
    };

    const orderedCollections = reorderCollections(filteredCollections);

    // Use the Search API to query by product, avoiding duplicate variations.
    const sliders = await Promise.all(
        orderedCollections
            .map(async collection => {
                const collectionInfo = await api({
                    collection: [{ slug: collection.slug }, { name: true, slug: true, parent: { slug: true } }],
                });

                if (!collectionInfo.collection) return null;

                const searchResult = await api({
                    search: [
                        {
                            input: {
                                collectionSlug: collection.slug,
                                groupByProduct: true,
                                take: 8,
                                sort: { price: SortOrder.DESC },
                            },
                        },
                        { items: ProductSearchSelector, totalItems: true },
                    ],
                });

                return {
                    ...collectionInfo.collection,
                    products: searchResult.search,
                };
            })
            .filter((x): x is Promise<any> => !!x),
    );

    const collections = await getCollections(r.context);
    const navigation = arrayToTree(collections);
    const promotionalBanners = await getActivePromotionalBanners(r.context);

    const returnedStuff = {
        props: {
            ...r.props,
            ...r.context,
            products: products.search.items,
            categories: collections,
            navigation,
            sliders,
            promotionalBanners,
        },
        revalidate: process.env.NEXT_REVALIDATE ? parseInt(process.env.NEXT_REVALIDATE) : 10,
    };

    return returnedStuff;
};
