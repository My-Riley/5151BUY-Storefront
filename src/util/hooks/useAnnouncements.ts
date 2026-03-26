import { useEffect, useState, useRef } from 'react';
import { storefrontApiQuery } from '@/src/graphql/client';
import { AnnouncementSelector, AnnouncementType } from '@/src/graphql/selectors';
import { SortOrder } from '@/src/zeus';
import { useChannels } from '@/src/state/channels';

interface UseAnnouncementsResult {
    announcements: AnnouncementType[];
    loading: boolean;
    error: string | null;
    refetch: () => Promise<void>;
}

export const useAnnouncements = (): UseAnnouncementsResult => {
    const ctx = useChannels();
    const [announcements, setAnnouncements] = useState<AnnouncementType[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);
    const currentLocaleRef = useRef(ctx.locale);

    const fetchAnnouncements = async () => {
        try {
            setLoading(true);
            setError(null);

            const result = await storefrontApiQuery(ctx)({
                activeAnnouncements: [
                    {
                        options: {
                            sort: { createdAt: SortOrder.DESC },
                            take: 50,
                        },
                    },
                    {
                        items: AnnouncementSelector,
                        totalItems: true,
                    },
                ],
            });

            const items = result.activeAnnouncements?.items || [];

            if (currentLocaleRef.current === ctx.locale) {
                setAnnouncements(items);
            }
        } catch (err) {
            console.error('Failed to fetch announcements:', err);
            setError(err instanceof Error ? err.message : 'Failed to fetch announcements');
            setAnnouncements([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        currentLocaleRef.current = ctx.locale;

        setAnnouncements([]);
        setError(null);
        setLoading(true);

        const timer = setTimeout(() => {
            fetchAnnouncements();
        }, 100);

        return () => clearTimeout(timer);
    }, [ctx.channel, ctx.locale]);

    return {
        announcements,
        loading,
        error,
        refetch: fetchAnnouncements,
    };
};
