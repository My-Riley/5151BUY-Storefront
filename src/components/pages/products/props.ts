import { SSGQuery } from '@/src/graphql/client';
import { ProductDetailSelector, ProductSearchSelector } from '@/src/graphql/selectors';
import { getCollections } from '@/src/graphql/sharedQueries';
import { ContextModel, makeStaticProps } from '@/src/lib/getStatic';
import { arrayToTree } from '@/src/util/arrayToTree';
import { isSizeGroup, sortSizes } from '@/src/util/sizeSorter';
import { SortOrder } from '@/src/zeus';

export const getStaticProps = async (context: ContextModel<{ slug?: string }>) => {
    const r = await makeStaticProps(['common', 'products'])(context);
    const language = r.props._nextI18Next?.initialLocale || 'en';
    const { slug } = context.params || {};
    const api = SSGQuery(r.context);

    const response =
        typeof slug === 'string'
            ? await api({
                  product: [{ slug }, ProductDetailSelector],
              })
            : null;

    if (!response?.product) return { notFound: true };

    const collections = await getCollections(r.context);
    const navigation = arrayToTree(collections);

    // Use Search API for related products to avoid duplicates
    const relatedProductsSearch = await api({
        search: [
            {
                input: {
                    collectionSlug: response.product?.collections[0]?.slug || 'search',
                    groupByProduct: true,
                    take: 8,
                    sort: { price: SortOrder.DESC },
                },
            },
            { items: ProductSearchSelector, totalItems: true },
        ],
    });

    // Use Search API for clients also bought to avoid duplicates
    const clientsAlsoBoughtSearch = await api({
        search: [
            { input: { collectionSlug: 'search', groupByProduct: true, take: 8, sort: { price: SortOrder.DESC } } },
            { items: ProductSearchSelector, totalItems: true },
        ],
    });

    // Transform Search API results to compatible format
    const transformSearchToCollection = (searchResult: any, collectionSlug: string) => ({
        name: collectionSlug === 'search' ? 'All Products' : collectionSlug,
        slug: collectionSlug,
        parent: { slug: '__root_collection__' },
        productVariants: {
            totalItems: searchResult.search.totalItems,
            items: searchResult.search.items.map((searchItem: any) => ({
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
    });

    const relatedProducts = {
        collection: transformSearchToCollection(
            relatedProductsSearch,
            response.product?.collections[0]?.slug || 'search',
        ),
    };

    const clientsAlsoBought = {
        collection: transformSearchToCollection(clientsAlsoBoughtSearch, 'search'),
    };

    const { optionGroups: _optionGroups, ...product } = response.product;

    // mapping option groups to match the color names <-> hex codes
    // const getFacetsValues = await SSGQuery(r.context)({
    //     facets: [{ options: { filter: { name: { eq: 'color' } } } }, { items: { values: { name: true, code: true } } }],
    // });

    const optionGroups = _optionGroups.map(og => {
        // Check if this is a size group (similar to color group detection in ProductOptions.tsx)
        const groupName = (og.name || '').toLowerCase();
        const groupCode = (og as any).code ? String((og as any).code).toLowerCase() : '';
        const isSize = isSizeGroup(groupName, groupCode);

        // First map options to get the final name (may be mapped from notInDemoStore)
        const mappedOptions = og.options.map(o => {
            // mapping option groups to match the color names <-> hex codes
            // const name =
            //     getFacetsValues.facets.items[0].values.find(v => v.name.toLowerCase() === o.code.toLowerCase())
            //         ?.code || o.name;

            const name = notInDemoStore.find(v => v.name.toLowerCase() === o.code.toLowerCase())?.code || o.name;
            return { ...o, name };
        });

        // Then sort based on whether it's a size group or not
        const sortedOptions = isSize
            ? mappedOptions.sort((a, b) => sortSizes(a.name, b.name))
            : mappedOptions.sort((a, b) => a.name.length - b.name.length || a.name.localeCompare(b.name));

        return {
            ...og,
            options: sortedOptions,
        };
    });

    const returnedStuff = {
        ...r.props,
        ...r.context,
        slug: context.params?.slug,
        product: {
            ...product,
            optionGroups,
        },
        collections,
        relatedProducts,
        clientsAlsoBought,
        navigation,
        language,
    };

    return {
        props: returnedStuff,
        revalidate: process.env.NEXT_REVALIDATE ? parseInt(process.env.NEXT_REVALIDATE) : 10,
    };
};

//THIS IS NOT IN DEMO STORE - BUT MAKE SENSE TO KEEP IT LIKE THIS
const notInDemoStore = [
    { name: 'blue', code: '#0000FF' },
    { name: 'pink', code: '#FFC0CB' },
    { name: 'black', code: '#000000' },
    { name: 'gray', code: '#808080' },
    { name: 'brown', code: '#964B00' },
    { name: 'wood', code: '#A1662F' },
    { name: 'yellow', code: '#FFFF00' },
    { name: 'green', code: '#008000' },
    { name: 'white', code: '#FFFFFF' },
    { name: 'red', code: '#FF0000' },
    { name: 'mustard', code: '#FFDB58' },
    { name: 'mint', code: '#98FF98' },
    { name: 'pearl', code: '#FDEEF4' },
];
