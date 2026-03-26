import { SSGQuery } from '@/src/graphql/client';
import {
    CollectionTileSelector,
    CollectionTileProductVariantType,
    CollectionTileProductVariantSelector,
    AnnouncementSelector,
    PromotionalBannerSelector,
} from '@/src/graphql/selectors';
import { SortOrder } from '@/src/zeus';

export const getCollections = async (params: { locale: string; channel: string }) => {
    const _collections = await SSGQuery(params)({
        collections: [{ options: { filter: { slug: { notEq: 'search' } } } }, { items: CollectionTileSelector }],
    });

    let variantForCollections: {
        id: string;
        productVariants?: { totalItems: number; items: CollectionTileProductVariantType[] };
    }[] = [];

    try {
        variantForCollections = await Promise.all(
            _collections.collections.items.map(async c => {
                const products = await SSGQuery(params)({
                    collection: [
                        { slug: c.slug },
                        {
                            productVariants: [
                                { options: { take: 4, sort: { priceWithTax: SortOrder.ASC } } },
                                { totalItems: true, items: CollectionTileProductVariantSelector },
                            ],
                        },
                    ],
                });
                return { ...c, productVariants: products.collection?.productVariants };
            }),
        );
    } catch (e) {
        variantForCollections = [];
    }
    const collections = _collections.collections.items.map(c => {
        const collection = variantForCollections.length
            ? variantForCollections.find(p => p.id === c.id)
            : { productVariants: { items: [], totalItems: 0 } };

        return { ...c, productVariants: collection?.productVariants };
    });

    return collections;
};

export const getActiveAnnouncements = async (params: { locale: string; channel: string }) => {
    try {
        const result = await SSGQuery(params)({
            activeAnnouncements: [
                {
                    options: {
                        sort: { createdAt: SortOrder.DESC },
                    },
                },
                {
                    items: AnnouncementSelector,
                    totalItems: true,
                },
            ],
        });

        return result.activeAnnouncements?.items || [];
    } catch (error) {
        console.error('Failed to fetch announcements:', error);
        return [];
    }
};

export const getRootCollections = async (params: { locale: string; channel: string }) => {
    try {
        const _collections = await SSGQuery(params)({
            collections: [
                { options: { filter: { slug: { notEq: 'search' } }, sort: { createdAt: SortOrder.ASC } } },
                { items: CollectionTileSelector },
            ],
        });

        const rootCollections = _collections.collections.items.filter(
            c => !c.parentId || c.parent?.slug === '__root_collection__',
        );

        return rootCollections;
    } catch (error) {
        console.error('Failed to fetch root collections:', error);
        return [];
    }
};

export const getActivePromotionalBanners = async (params: { locale: string; channel: string }) => {
    try {
        const result = await SSGQuery(params)({
            activePromotionalBanners: PromotionalBannerSelector,
        });

        return result.activePromotionalBanners || [];
    } catch (error) {
        console.error('Failed to fetch promotional banners:', error);
        return [];
    }
};
