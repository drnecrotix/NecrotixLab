export type GoogleReviewLinks = { profileUrl: string; writeUrl: string };

export const emptyGoogleReviewLinks: GoogleReviewLinks = { profileUrl: '', writeUrl: '' };

function googleReviewUrl(value: unknown): string {
    if (typeof value !== 'string') return '';
    const raw = value.trim();
    if (!raw || raw.length > 2048 || [...raw].some(char => char.charCodeAt(0) < 33 || char.charCodeAt(0) === 127) || raw.includes('\\')) return '';
    let url: URL;
    try {
        url = new URL(raw);
    } catch {
        return '';
    }
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return '';

    const { hostname, pathname, searchParams } = url;
    const google = ['google.com', 'www.google.com', 'google.bg', 'www.google.bg'].includes(hostname);
    const mapsHost = ['maps.google.com', 'maps.google.bg'].includes(hostname);
    const hasPlace = ['cid', 'q', 'query', 'query_place_id'].some(key => Boolean(searchParams.get(key)));
    const mapsPath = /^\/maps\/(?:place|search|reviews)\/[^/]/.test(pathname);
    const mapsQuery = (/^\/maps(?:\/search)?\/?$/.test(pathname) || (mapsHost && pathname === '/')) && hasPlace;
    const officialWrite = (google || hostname === 'search.google.com')
        && pathname === '/local/writereview' && Boolean(searchParams.get('placeid'));
    const valid = ((google || mapsHost) && (mapsPath || mapsQuery))
        || officialWrite
        || (['maps.app.goo.gl', 'share.google'].includes(hostname) && /^\/[\w-]+\/?$/.test(pathname))
        || (hostname === 'g.page' && /^\/r\/[\w-]+(?:\/review)?\/?$/.test(pathname))
        || (hostname === 'goo.gl' && /^\/maps\/[\w-]+\/?$/.test(pathname));
    return valid ? url.href : '';
}

export function normalizeGoogleReviewLinks(value: unknown): GoogleReviewLinks {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) return { ...emptyGoogleReviewLinks };
    const links = value as Partial<GoogleReviewLinks>;
    return { profileUrl: googleReviewUrl(links.profileUrl), writeUrl: googleReviewUrl(links.writeUrl) };
}

export function readGoogleReviewLinks(form: FormData): GoogleReviewLinks | undefined {
    if (!form.has('googleReviewsProfileUrl') && !form.has('googleReviewsWriteUrl')) return undefined;
    const read = (key: string, label: string) => {
        const input = form.get(key);
        if (input === null || (typeof input === 'string' && !input.trim())) return '';
        const url = googleReviewUrl(input);
        if (!url) throw new Error(label + ' must be a Google Maps or Google Business Profile review link (HTTPS).');
        return url;
    };
    return {
        profileUrl: read('googleReviewsProfileUrl', 'Google profile link'),
        writeUrl: read('googleReviewsWriteUrl', 'Google review request link'),
    };
}
