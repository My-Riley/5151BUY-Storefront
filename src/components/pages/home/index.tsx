import styled from '@emotion/styled';
import { InferGetStaticPropsType } from 'next';
import React from 'react';
import { useTranslation } from 'next-i18next';
import { Stack, ContentContainer } from '@/src/components/atoms';
import { HomePageSliders } from '@/src/components/organisms/HomePageSliders';
import { Hero } from '@/src/components/organisms/Hero';
import { Layout } from '@/src/layouts';
import type { getStaticProps } from './props';

const Main = styled(Stack)`
    padding: 0 0 4rem 0;
`;

export const Home: React.FC<InferGetStaticPropsType<typeof getStaticProps>> = props => {
    const { t } = useTranslation('homepage');

    // Retrieve the first enabled promotional banner
    const activeBanner = props.promotionalBanners?.[0];

    return (
        <Layout navigation={props.navigation} categories={props.categories} pageTitle={t('seo.home')}>
            <Main w100 column gap="4rem">
                {activeBanner && (
                    <Hero
                        cta={activeBanner.ctaText}
                        h1={activeBanner.title}
                        h2={activeBanner.subtitle}
                        desc={activeBanner.description}
                        link={activeBanner.products?.[0]?.slug ? `/products/${activeBanner.products[0].slug}` : '/'}
                        image={activeBanner.products?.[0]?.featuredAsset?.preview || ''}
                    />
                )}
                <ContentContainer>
                    <HomePageSliders sliders={props.sliders} seeAllText={t('see-all')} />
                </ContentContainer>
            </Main>
        </Layout>
    );
};
