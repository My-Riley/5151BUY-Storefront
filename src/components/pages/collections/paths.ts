import { SSGQuery } from '@/src/graphql/client';
import { channels, DEFAULT_CHANNEL } from '@/src/lib/consts';
import { getAllPossibleWithChannels } from '@/src/lib/getStatic';

const getCollectionsPaths = async () => {
    const allPaths = getAllPossibleWithChannels();
    const resp = await Promise.all(
        allPaths.map(async path => {
            const channel = channels.find(c => c.slug === path.params.channel)?.channel ?? DEFAULT_CHANNEL;
            const data = await SSGQuery({ channel, locale: path.params.locale })({
                collections: [
                    { options: { filter: { slug: { notEq: 'search' } }, topLevelOnly: true } },
                    {
                        items: {
                            id: true,
                            slug: true,
                            children: {
                                id: true,
                                slug: true,
                                children: {
                                    id: true,
                                    slug: true,
                                },
                            },
                        },
                    },
                ],
            }).then(d => {
                const routes: { params: { id: string; slug: string[]; locale: string; channel: string } }[] = [];
                d.collections?.items.forEach(level1 => {
                    routes.push({
                        params: {
                            id: level1.id,
                            slug: [level1.slug],
                            locale: path.params.locale,
                            channel: path.params.channel,
                        },
                    });
                    level1.children?.forEach(level2 => {
                        routes.push({
                            params: {
                                id: level2.id,
                                slug: [level1.slug, level2.slug],
                                locale: path.params.locale,
                                channel: path.params.channel,
                            },
                        });
                        level2.children?.forEach(level3 => {
                            routes.push({
                                params: {
                                    id: level3.id,
                                    slug: [level1.slug, level2.slug, level3.slug],
                                    locale: path.params.locale,
                                    channel: path.params.channel,
                                },
                            });
                        });
                    });
                });

                return routes;
            });
            return data;
        }),
    );
    return resp.flat();
};

export const getStaticPaths = async () => {
    const paths = await getCollectionsPaths();
    return { paths, fallback: 'blocking' };
};
