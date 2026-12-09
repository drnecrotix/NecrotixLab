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

export const DEFAULT_PODCAST_TITLE = 'Necrotix Night';

export function normalizePodcastSettings(value: unknown) {
    const r = record(value);
    const rawTitle = podcastText(r.title, 120);
    const title = !rawTitle || rawTitle.toLowerCase() === 'necrotix unfiltered' ? DEFAULT_PODCAST_TITLE : rawTitle;
    const description = podcastText(r.description, 4000);
    const about = podcastText(r.about, 4000);
    return {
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
        audio: podcastUrl(r.audio),
        spotify: podcastUrl(r.spotify),
        youtube: podcastYouTubeId(r.youtube),
        transcript: podcastText(r.transcript, 80000),
        published: r.published === true,
        featured: r.featured === true,
        sourceGuid: podcastText(r.sourceGuid, 2048),
    };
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
