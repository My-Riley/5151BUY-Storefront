// export const DEFAULT_CHANNEL = 'pl-channel';
// export const DEFAULT_LOCALE = 'pl';
// export const DEFAULT_NATIONAL_LOCALE = 'pl';
// export const DEFAULT_CHANNEL_SLUG = 'pl';

// export const channels = [
//     {
//         slug: DEFAULT_CHANNEL_SLUG,
//         channel: DEFAULT_CHANNEL,
//         nationalLocale: DEFAULT_NATIONAL_LOCALE,
//         locales: ['pl', 'en'],
//     },
//     { slug: 'de', channel: 'de-channel', nationalLocale: 'de', locales: ['de', 'en'] },
//     { slug: 'cz', channel: 'cz-channel', nationalLocale: 'cz', locales: ['cz', 'en'] },
// ];

export const DEFAULT_CHANNEL = 'default-channel';
export const DEFAULT_CHANNEL_SLUG = 'us';

export const DEFAULT_LOCALE = 'en';
export const DEFAULT_NATIONAL_LOCALE = 'us';

export const channels = [
    {
        slug: 'us',
        channel: DEFAULT_CHANNEL,
        nationalLocale: 'us',
        locales: ['en', 'zh', 'vi'],
    },
    {
        slug: 'cn',
        channel: 'cn-channel',
        nationalLocale: 'cn',
        locales: ['zh', 'en'],
    },
    {
        slug: 'vn',
        channel: 'vn-channel',
        nationalLocale: 'vn',
        locales: ['vi', 'en', 'zh'],
    },
];
