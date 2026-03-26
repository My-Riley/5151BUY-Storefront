import React, { useEffect, useState } from 'react';

import { TH1, TP, ContentContainer, Stack, Price, Link } from '@/src/components/atoms';
import { FullWidthButton, FullWidthSecondaryButton } from '@/src/components/molecules/Button';
import { ProductPageProductsSlider } from '@/src/components/organisms/ProductPageProductsSlider';
// import { NotifyMeForm } from '@/src/components/molecules/NotifyMeForm';
// import { ProductPhotosPreview } from '@/src/components/organisms/ProductPhotosPreview';
import { Layout } from '@/src/layouts';
import styled from '@emotion/styled';
import { Check, X } from 'lucide-react';
import { InferGetStaticPropsType } from 'next';

import { Trans, useTranslation } from 'next-i18next';
import { ProductOptions } from '@/src/components/organisms/ProductOptions';
import { Breadcrumbs } from '@/src/components/molecules';
import { useProduct } from '@/src/state/product';
import { ProductPhotosPreview } from '@/src/components/organisms/ProductPhotosPreview';
import { getStaticProps } from '@/src/components/pages/products/props';
import { ProductDescription } from '@/src/components/molecules/ProductDescription';
import { storefrontApiQuery } from '@/src/graphql/client';
import { useChannels } from '@/src/state/channels';
import { ProductVariantTileType, productVariantTileSelector } from '@/src/graphql/selectors';
import { SizeGuideModal } from '@/src/components/atoms/SizeGuideModal';

export const ProductPage: React.FC<InferGetStaticPropsType<typeof getStaticProps>> = props => {
    if (!props.product) {
        return null;
    }
    const { t } = useTranslation('products');
    const { t: breadcrumb } = useTranslation('common');
    const ctx = useChannels();
    const { product, variant, addingError, productOptionsGroups, handleOptionClick, handleBuyNow, handleAddToCart } =
        useProduct();

    const breadcrumbs = [
        { name: breadcrumb('breadcrumbs.home'), href: '/' },
        { name: props.product.name, href: `/products/${props.product.slug}` },
    ];

    const [recentlyProducts, setRecentlyProducts] = useState<ProductVariantTileType[]>([]);
    const [isSizeGuideOpen, setIsSizeGuideOpen] = useState(false);

    useEffect(() => {
        if (typeof window === 'undefined') return;
        const fetchData = async () => {
            try {
                const cookie = window.document.cookie.split('; ').find(row => row.startsWith('recentlyViewed'));
                if (!cookie) return;
                const recentlyViewed = cookie.split('=')[1].split(',');
                const { collection } = await storefrontApiQuery(ctx)({
                    collection: [
                        { slug: 'all' },
                        {
                            productVariants: [
                                { options: { filter: { id: { in: recentlyViewed } } } },
                                { items: productVariantTileSelector },
                            ],
                        },
                    ],
                });
                if (collection?.productVariants?.items.length) setRecentlyProducts(collection.productVariants.items);
            } catch (error) {
                console.log(error);
            }
        };
        fetchData();
    }, [product?.id]);

    return (
        <Layout categories={props.collections} navigation={props.navigation}>
            <ContentContainer>
                <Wrapper column>
                    <Breadcrumbs breadcrumbs={breadcrumbs} />
                    <Main gap="5rem">
                        <StickyLeft w100 itemsCenter justifyCenter gap="2.5rem">
                            <ProductPhotosPreview
                                // 1.product
                                featuredAsset={product?.featuredAsset}
                                images={product?.assets}
                                name={product?.name}
                                // 2.variant
                                // featuredAsset={variant?.featuredAsset ?? product?.featuredAsset}
                                // images={variant?.assets ?? product?.assets}
                                // name={product?.name}
                            />
                        </StickyLeft>
                        <StyledStack w100 column gap="2rem">
                            <ProductInfoStack w100 column gap="1rem">
                                {product?.collections
                                    .filter(c => c.slug !== 'all' && c.slug !== 'search')
                                    .sort(() => -1)
                                    .slice(0, 1)
                                    .map(c => {
                                        const href =
                                            c.parent?.slug !== '__root_collection__'
                                                ? `/collections/${c.parent?.slug}/${c.slug}`
                                                : `/collections/${c.slug}`;
                                        return (
                                            <CategoryBlock href={href} key={c.slug}>
                                                <TP
                                                    size="1.25rem"
                                                    color="subtitle"
                                                    upperCase
                                                    weight={500}
                                                    style={{ letterSpacing: '0.5px' }}>
                                                    {c.name}
                                                </TP>
                                            </CategoryBlock>
                                        );
                                    })}
                                <TH1 size="2.5rem">{product?.name}</TH1>
                                {variant && <Price price={variant.priceWithTax} currencyCode={variant.currencyCode} />}
                            </ProductInfoStack>
                            <Stack w100 column gap="1rem">
                                {product && product.variants.length > 1 ? (
                                    <ProductOptions
                                        productOptionsGroups={productOptionsGroups}
                                        handleClick={handleOptionClick}
                                        addingError={addingError}
                                        sizeGuide={
                                            product?.customFields && (product.customFields as any)?.sizeGuide
                                                ? (product.customFields as any).sizeGuide
                                                : undefined
                                        }
                                        onSizeGuideClick={() => setIsSizeGuideOpen(true)}
                                    />
                                ) : null}
                            </Stack>
                            <Stack w100 gap="1rem" column>
                                {variant && variant.stockLevel === 'LOW_STOCK' && (
                                    <MakeItQuick size="1.5rem" weight={500}>
                                        <Trans
                                            i18nKey="stock-levels.low-stock"
                                            t={t}
                                            values={{ value: variant?.stockLevel }}
                                            components={{ 1: <span></span> }}
                                        />
                                    </MakeItQuick>
                                )}
                                <StockInfo
                                    comingSoon={!variant}
                                    outOfStock={variant?.stockLevel === 'OUT_OF_STOCK'}
                                    itemsCenter
                                    gap="0.25rem">
                                    {!variant ? null : variant.stockLevel === 'IN_STOCK' ||
                                      variant.stockLevel === 'LOW_STOCK' ? (
                                        <Check size="1.75rem" />
                                    ) : (
                                        <X />
                                    )}
                                    <TP>
                                        {!variant
                                            ? null
                                            : variant.stockLevel === 'IN_STOCK' || variant.stockLevel === 'LOW_STOCK'
                                              ? t('stock-levels.in-stock')
                                              : t('stock-levels.out-of-stock')}
                                    </TP>
                                </StockInfo>
                            </Stack>
                            {variant && variant.stockLevel !== 'OUT_OF_STOCK' && (
                                <Stack w100 gap="2.5rem" justifyBetween column>
                                    <FullWidthButton
                                        style={{ textTransform: 'uppercase', padding: '1.5rem' }}
                                        onClick={handleAddToCart}>
                                        {t('add-to-cart')}
                                    </FullWidthButton>
                                    <FullWidthSecondaryButton
                                        style={{ textTransform: 'uppercase', padding: '1.5rem' }}
                                        onClick={handleBuyNow}>
                                        {t('buy-now')}
                                    </FullWidthSecondaryButton>
                                </Stack>
                            )}
                            {/* {!variant ? null : variant.stockLevel === 'OUT_OF_STOCK' ? (
                                <NotifyMeForm />
                            ) : (
                                <Stack w100 gap="2.5rem" justifyBetween column>
                                    <FullWidthButton
                                        style={{ textTransform: 'uppercase', padding: '1.5rem' }}
                                        onClick={handleAddToCart}>
                                        {t('add-to-cart')}
                                    </FullWidthButton>
                                    <FullWidthSecondaryButton
                                        style={{ textTransform: 'uppercase', padding: '1.5rem' }}
                                        onClick={handleBuyNow}>
                                        {t('buy-now')}
                                    </FullWidthSecondaryButton>
                                </Stack>
                            )} */}
                            <ProductDescription
                                defaultOpenIndexes={[1]}
                                data={[
                                    {
                                        title: t('details'),
                                        children: (
                                            <Stack column style={{ marginTop: '1.5rem' }}>
                                                <Stack>
                                                    <TP color="subtitle">{t('sku')}</TP>
                                                    <TP color="subtitle">&nbsp;{variant?.sku}</TP>
                                                </Stack>
                                                {variant?.customFields && (variant.customFields as any).weight && (
                                                    <Stack>
                                                        <TP color="subtitle">{t('weight')}</TP>
                                                        <TP color="subtitle">
                                                            &nbsp;{(variant.customFields as any).weight}g
                                                        </TP>
                                                    </Stack>
                                                )}
                                                {variant?.options.length ? (
                                                    <Stack column>
                                                        {variant?.options.map(option => (
                                                            <Stack key={option.code}>
                                                                <TP color="subtitle">{option.name}</TP>
                                                            </Stack>
                                                        ))}
                                                    </Stack>
                                                ) : null}
                                            </Stack>
                                        ),
                                    },
                                    {
                                        title: t('description'),
                                        children: (
                                            <DescriptionContent
                                                dangerouslySetInnerHTML={{ __html: product?.description || '' }}
                                            />
                                        ),
                                    },
                                ]}
                            />
                        </StyledStack>
                    </Main>
                    {/* 在里展示 Product details*/}
                    {product?.customFields && (product.customFields as any)?.productDetails && (
                        <ProductDetailsWrapper>
                            <ProductDescription
                                defaultOpenIndexes={[]}
                                data={[
                                    {
                                        title: t('product-details'),
                                        children: (
                                            <ProductDetailsContent
                                                dangerouslySetInnerHTML={{
                                                    __html: (product.customFields as any).productDetails,
                                                }}
                                            />
                                        ),
                                    },
                                ]}
                            />
                        </ProductDetailsWrapper>
                    )}
                    <ProductPageProductsSlider
                        title={t('clients-also-bought')}
                        products={props.clientsAlsoBought?.collection?.productVariants?.items ?? []}
                    />
                    <ProductPageProductsSlider title={t('recently-viewed')} products={recentlyProducts ?? []} />
                </Wrapper>
            </ContentContainer>
            {product?.customFields && (product.customFields as any)?.sizeGuide && (
                <SizeGuideModal
                    isOpen={isSizeGuideOpen}
                    onClose={() => setIsSizeGuideOpen(false)}
                    content={(product.customFields as any).sizeGuide}
                />
            )}
        </Layout>
    );
};

const CategoryBlock = styled(Link)`
    width: fit-content;
`;

const ProductInfoStack = styled(Stack)`
    border-bottom: 2px solid ${({ theme }) => theme.gray(100)};
    padding-bottom: 7.5rem;
`;

const Wrapper = styled(Stack)`
    padding-top: 2rem;
    @media (min-width: ${p => p.theme.breakpoints.xl}) {
        padding: 3.5rem 0;
    }
`;

const MakeItQuick = styled(TP)`
    color: ${({ theme }) => theme.error};
`;

const StickyLeft = styled(Stack)`
    @media (min-width: 1024px) {
        position: sticky;
        top: 12rem;
        z-index: 20;
    }
`;

const StockInfo = styled(Stack)<{ outOfStock?: boolean; comingSoon?: boolean }>`
    white-space: nowrap;
    color: ${p => (p.outOfStock ? p.theme.error : p.comingSoon ? p.theme.gray(800) : 'inherit')};
    width: max-content;
    @media (min-width: 1024px) {
        width: 100%;
    }
`;

const StyledStack = styled(Stack)`
    justify-content: center;
    align-items: center;
    @media (min-width: 1024px) {
        justify-content: flex-start;
        align-items: flex-start;
    }
`;

const Main = styled(Stack)`
    padding: 1.5rem 0;
    flex-direction: column;
    align-items: start;
    @media (min-width: 1024px) {
        flex-direction: row;
        padding: 4rem 0;
    }
    margin-bottom: 2rem;
    border-bottom: 1px solid ${({ theme }) => theme.gray(100)};
`;

const ProductDetailsWrapper = styled.div`
    width: 100%;
    padding: 2rem 0;
    margin-bottom: 2rem;
`;

const ProductDetailsContent = styled.div`
    color: ${({ theme }) => theme.gray(800)};
    line-height: 1.8;
    font-size: 1rem;
    margin-top: 1.5rem;
    word-wrap: break-word;

    /* 标题样式 */
    h1,
    h2,
    h3,
    h4,
    h5,
    h6 {
        margin-top: 2rem;
        margin-bottom: 1rem;
        font-weight: 600;
        color: ${({ theme }) => theme.gray(900)};
        line-height: 1.3;

        &:first-child {
            margin-top: 0;
        }
    }

    h1 {
        font-size: 2rem;
        border-bottom: 2px solid ${({ theme }) => theme.gray(200)};
        padding-bottom: 0.5rem;
    }

    h2 {
        font-size: 1.75rem;
    }

    h3 {
        font-size: 1.5rem;
    }

    h4 {
        font-size: 1.25rem;
    }

    /* 段落样式 */
    p {
        margin-bottom: 1rem;

        &:last-child {
            margin-bottom: 0;
        }
    }

    /* 图片样式 */
    img {
        display: block;
        max-width: 100%;
        height: auto;
        margin: 1.5rem 0;
        border-radius: 4px;
    }

    /* 列表样式 */
    ul,
    ol {
        margin: 1rem 0;
        padding-left: 2rem;

        li {
            margin-bottom: 0.5rem;
            line-height: 1.6;
        }

        ul,
        ol {
            margin: 0.5rem 0;
        }
    }

    ul {
        list-style-type: disc;

        ul {
            list-style-type: circle;
        }
    }

    ol {
        list-style-type: decimal;
    }

    /* 链接样式 */
    a {
        color: ${({ theme }) => theme.gray(900)};
        text-decoration: underline;
        transition: opacity 0.2s;

        &:hover {
            opacity: 0.7;
        }
    }

    /* 文本格式 */
    strong,
    b {
        font-weight: 600;
        color: ${({ theme }) => theme.gray(900)};
    }

    em,
    i {
        font-style: italic;
    }

    /* 引用块样式 */
    blockquote {
        margin: 1.5rem 0;
        padding: 1rem 1.5rem;
        border-left: 4px solid ${({ theme }) => theme.gray(300)};
        background-color: ${({ theme }) => theme.gray(50)};
        color: ${({ theme }) => theme.gray(700)};

        p:last-child {
            margin-bottom: 0;
        }
    }

    /* 代码样式 */
    code {
        background-color: ${({ theme }) => theme.gray(100)};
        padding: 0.2rem 0.4rem;
        border-radius: 3px;
        font-size: 0.9em;
        font-family: 'Courier New', Courier, monospace;
    }

    pre {
        background-color: ${({ theme }) => theme.gray(100)};
        padding: 1rem;
        border-radius: 4px;
        overflow-x: auto;
        margin: 1rem 0;

        code {
            background-color: transparent;
            padding: 0;
        }
    }

    /* 表格样式 */
    table {
        width: 100%;
        margin: 1.5rem 0;
        border-collapse: collapse;
        overflow-x: auto;
        display: block;

        @media (min-width: 768px) {
            display: table;
        }

        thead {
            background-color: ${({ theme }) => theme.gray(100)};
        }

        th,
        td {
            border: 1px solid ${({ theme }) => theme.gray(300)};
            padding: 0.75rem 1rem;
            text-align: left;
        }

        th {
            font-weight: 600;
            color: ${({ theme }) => theme.gray(900)};
        }

        tr:nth-of-type(even) {
            background-color: ${({ theme }) => theme.gray(50)};
        }

        tr:hover {
            background-color: ${({ theme }) => theme.gray(100)};
        }
    }

    /* 分隔线样式 */
    hr {
        border: none;
        border-top: 1px solid ${({ theme }) => theme.gray(200)};
        margin: 2rem 0;
    }

    /* 视频/iframe样式 */
    iframe,
    video {
        max-width: 100%;
        margin: 1.5rem 0;
    }
`;

const DescriptionContent = styled.div`
    color: ${({ theme }) => theme.gray(600)};
    line-height: 1.6;
    font-size: 1rem;
    margin-top: 1.5rem;

    p {
        margin-bottom: 1rem;
    }

    img {
        display: block;
        max-width: 100%;
        height: auto;
        margin: 1rem 0;
    }

    h1,
    h2,
    h3,
    h4,
    h5,
    h6 {
        margin-top: 1.5rem;
        margin-bottom: 0.75rem;
        font-weight: 600;
        color: ${({ theme }) => theme.gray(900)};
    }

    ul,
    ol {
        margin: 1rem 0;
        padding-left: 1.5rem;
    }

    li {
        margin-bottom: 0.5rem;
    }

    a {
        color: ${({ theme }) => theme.gray(900)};
        text-decoration: underline;

        &:hover {
            opacity: 0.7;
        }
    }

    strong,
    b {
        font-weight: 600;
        color: ${({ theme }) => theme.gray(800)};
    }

    em,
    i {
        font-style: italic;
    }

    table {
        width: 100%;
        margin: 1rem 0;
        border-collapse: collapse;

        th,
        td {
            border: 1px solid ${({ theme }) => theme.gray(300)};
            padding: 0.5rem;
            text-align: left;
        }

        th {
            background-color: ${({ theme }) => theme.gray(100)};
            font-weight: 600;
        }
    }
`;
