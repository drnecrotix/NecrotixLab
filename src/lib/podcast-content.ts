export const PODCAST_CONFIG_SLUG = '__podcast-config';
export const PODCAST_EPISODE_PREFIX = '__podcast-episode-';

export function podcastText(value: unknown, max: number): string {
    return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function record(value: unknown): Record<string, unknown> {
    return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

export function podcastUrl(value: unknown): string {
    const raw = podcastText(value, 2048);
    try {
        const url = new URL(raw);
        return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
    } catch { return ''; }
}

export function podcastImage(value: unknown): string {
    const raw = podcastText(value, 2048);
    if (raw.startsWith('/') && !raw.startsWith('//') && !raw.includes('\\')) return raw;
    return podcastUrl(raw);
}

export function podcastYouTubeId(value: unknown): string {
    const raw = podcastText(value, 2048);
    if (/^[A-Za-z0-9_-]{11}$/.test(raw)) return raw;
    try {
        const url = new URL(raw);
        if (url.protocol !== 'https:' || url.username || url.password) return '';
        const id = url.hostname === 'youtu.be' ? url.pathname.slice(1)
            : ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com'].includes(url.hostname)
                ? (url.searchParams.get('v') || url.pathname.match(/^\/(?:embed|live|shorts)\/([^/]+)$/)?.[1] || '') : '';
        return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : '';
    } catch { return ''; }
}

export function podcastThreadsUrl(value: unknown): string {
    const safe = podcastUrl(value);
    if (!safe) return '';
    const url = new URL(safe);
    if (!['threads.com', 'www.threads.com', 'threads.net', 'www.threads.net'].includes(url.hostname) || url.port || !/^\/@[a-zA-Z0-9._]+\/?$/.test(url.pathname)) return '';
    return url.origin + url.pathname;
}

export function podcastRevolutUrl(value: unknown): string {
    const safe = podcastUrl(value);
    if (!safe) return '';
    const url = new URL(safe);
    if (url.port) return '';
    if (url.hostname === 'revolut.me' && /^\/[A-Za-z0-9._-]+(?:\/[^/]+)*\/?$/.test(url.pathname)) return url.href;
    if (url.hostname === 'checkout.revolut.com' && /^\/payment-link\/[A-Za-z0-9-]+\/?$/.test(url.pathname)) return url.href;
    return '';
}

export const DEFAULT_PODCAST_TITLE = 'Necrotix Night';

export const PODCAST_PLATFORM_ICONS = ['spotify', 'youtube', 'podcast', 'rss', 'soundcloud', 'amazon', 'link'] as const;
export type PodcastPlatformIcon = (typeof PODCAST_PLATFORM_ICONS)[number];
export type PodcastPlatform = { label: string; url: string; icon: PodcastPlatformIcon };
export const MAX_PODCAST_PLATFORMS = 40;

export const PODCAST_LANDING_COPY = {
    eyebrow: 'An independent podcast',
    listenHeading: 'Where to listen',
    listenIntro: 'Choose your podcast app.',
    aboutLabel: 'About the show',
    aboutHeading: 'What does being online do to us?',
    topicsHeading: 'What we talk about',
    episodesHeading: 'Episodes',
    emptyTitle: 'The first episode is in the works',
    emptyDescription: 'When it’s out, you’ll find a short introduction here and a direct link to listen.',
    contactLabel: 'Suggest a topic',
} as const;

export function normalizePodcastPlatforms(value: unknown): PodcastPlatform[] {
    if (!Array.isArray(value)) return [];
    const seen = new Set<string>();
    const result: PodcastPlatform[] = [];
    for (const raw of value.slice(0, MAX_PODCAST_PLATFORMS)) {
        const row = record(raw);
        const label = podcastText(row.label, 80);
        const url = podcastUrl(row.url);
        if (!label || !url || seen.has(url)) continue;
        seen.add(url);
        const icon = PODCAST_PLATFORM_ICONS.find(entry => entry === row.icon) ?? 'link';
        result.push({ label, url, icon });
    }
    return result;
}

export function parsePodcastPlatformsField(value: unknown): PodcastPlatform[] | null {
    if (typeof value !== 'string' || value.length > 100_000) return null;
    try {
        const parsed: unknown = JSON.parse(value);
        return Array.isArray(parsed) ? normalizePodcastPlatforms(parsed) : null;
    } catch { return null; }
}

function normalizePodcastLanding(value: unknown, title: string) {
    const row = record(value);
    function copy(key: keyof typeof PODCAST_LANDING_COPY) {
        return typeof row[key] === 'string' ? podcastText(row[key], key.endsWith('Description') ? 1000 : 160) : PODCAST_LANDING_COPY[key];
    }
    const headings = Object.fromEntries((Object.keys(PODCAST_LANDING_COPY) as (keyof typeof PODCAST_LANDING_COPY)[]).map(key => [key, copy(key)])) as Record<keyof typeof PODCAST_LANDING_COPY, string>;
    if (title !== DEFAULT_PODCAST_TITLE && typeof row.aboutHeading !== 'string') headings.aboutHeading = 'About the podcast';
    const topics = typeof row.topics === 'string' ? podcastText(row.topics, 800)
        : title === DEFAULT_PODCAST_TITLE ? 'Technology\nPsychology\nOnline culture' : '';
    return {
        ...headings,
        donateUrl: podcastRevolutUrl(row.donateUrl),
        photo: podcastImage(row.photo),
        photoAlt: podcastText(row.photoAlt, 200),
        photoCredit: podcastText(row.photoCredit, 120),
        contactUrl: typeof row.contactUrl === 'string' ? podcastImage(row.contactUrl) : '/contact',
        topics,
        showAbout: row.showAbout !== false,
        showEpisodes: row.showEpisodes !== false,
    };
}

export function normalizePodcastSettings(value: unknown) {
    const r = record(value);
    const rawTitle = podcastText(r.title, 120);
    const title = !rawTitle || rawTitle.toLowerCase() === 'necrotix unfiltered' ? DEFAULT_PODCAST_TITLE : rawTitle;
    const description = podcastText(r.description, 4000);
    const about = podcastText(r.about, 4000);
    const legacy = [
        { label: 'Spotify', url: r.spotify, icon: 'spotify' },
        { label: 'YouTube', url: r.youtube, icon: 'youtube' },
        { label: 'Apple Podcasts', url: r.apple, icon: 'podcast' },
        { label: 'RSS', url: r.rss, icon: 'rss' },
    ];
    return {
        layout: r.layout === 'catalog' ? 'catalog' as const : 'external' as const,
        platforms: normalizePodcastPlatforms(Array.isArray(r.platforms) ? r.platforms : legacy),
        landing: normalizePodcastLanding(r.landing, title),
        enabled: r.enabled === true,
        title,
        description: !description ||
            description === 'Technology. Society. Human nature. Perspectives beyond the surface.' ||
            (title === DEFAULT_PODCAST_TITLE && description === 'After-hours conversations about technology, society, and what makes us human.')
            ? 'Late-night conversations about technology and human behavior: how digital life shapes what we notice, believe, and do.'
            : description,
        about,
        host: podcastText(r.host, 120) || 'Dr. Necrotix',
        cover: podcastImage(r.cover),
        spotify: podcastUrl(r.spotify),
        youtube: podcastUrl(r.youtube),
        apple: podcastUrl(r.apple),
        rss: podcastUrl(r.rss),
        threadsBannerEnabled: r.threadsBannerEnabled === true,
        threadsUrl: podcastThreadsUrl(r.threadsUrl),
        threadsBannerTitle: podcastText(r.threadsBannerTitle, 120) || 'Continue the conversation',
        threadsBannerDescription: podcastText(r.threadsBannerDescription, 500) || 'Follow the podcast on Threads for thoughts, updates and discussions between episodes.',
        threadsBannerCta: podcastText(r.threadsBannerCta, 60) || 'Follow on Threads',
        threadsBannerImage: podcastImage(r.threadsBannerImage),
    };
}

export function normalizePodcastEpisode(value: unknown) {
    const r = record(value);
    const date = podcastText(r.date, 10);
    const validDate = /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date)) && new Date(date).toISOString().slice(0, 10) === date;
    return {
        title: podcastText(r.title, 180),
        description: podcastText(r.description, 12000),
        category: podcastText(r.category, 80),
        date: validDate ? date : '',
        duration: podcastText(r.duration, 32),
        cover: podcastImage(r.cover),
        externalUrl: podcastUrl(r.externalUrl),
        externalLabel: podcastText(r.externalLabel, 80),
        audio: podcastUrl(r.audio),
        spotify: podcastUrl(r.spotify),
        youtube: podcastYouTubeId(r.youtube),
        transcript: podcastText(r.transcript, 80000),
        published: r.published === true,
        featured: r.featured === true,
        sourceGuid: podcastText(r.sourceGuid, 2048),
    };
}

export function podcastEpisodeDestination(episode: Pick<ReturnType<typeof normalizePodcastEpisode>, 'externalUrl' | 'externalLabel' | 'spotify' | 'youtube'>) {
    if (episode.externalUrl) return { url: episode.externalUrl, label: episode.externalLabel || 'Listen to episode' };
    if (episode.spotify) return { url: episode.spotify, label: 'Listen on Spotify' };
    if (episode.youtube) return { url: 'https://www.youtube.com/watch?v=' + episode.youtube, label: 'Listen on YouTube' };
    return null;
}

export function podcastEpisodeSlug(value: string) {
    return /^[a-z0-9][a-z0-9-]{0,99}$/.test(value) ? value : '';
}

export function podcastIsPublished(episode: ReturnType<typeof normalizePodcastEpisode>, now = new Date()) {
    return episode.published && Boolean(episode.title) && (!episode.date || episode.date <= now.toISOString().slice(0, 10));
}

export function episodeFilterHref(query: string, category = '') {
    const params = new URLSearchParams();
    if (query) params.set('q', query);
    if (category) params.set('category', category);
    const search = params.toString();
    return '/podcast' + (search ? '?' + search : '') + '#episodes';
}

export function matchesEpisodeFilters(episode: { title: string; description: string; category: string }, query: string, category: string) {
    if (category && episode.category !== category) return false;
    const searchText = [episode.title, episode.description, episode.category].join(' ').normalize('NFC').toLowerCase();
    return query.normalize('NFC').trim().toLowerCase().split(/\s+/).every(word => searchText.includes(word));
}
