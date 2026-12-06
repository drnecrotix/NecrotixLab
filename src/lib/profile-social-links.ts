export type ProfileSocialLink = { label: string; url: string };

export const maxExtraProfileLinks = 6;
export const maxProfileLabelLength = 36;
export const maxProfileUrlLength = 512;

function linkFrom(label: unknown, url: unknown): ProfileSocialLink | null {
    if (typeof label !== 'string' || typeof url !== 'string') return null;
    const name = label.trim();
    const raw = url.trim();
    if (!name || name.length > maxProfileLabelLength || /[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(name)) return null;
    if (raw.length > maxProfileUrlLength || !/^https:\/\//i.test(raw) || /[\s\\]/.test(raw)) return null;
    try {
        const parsed = new URL(raw);
        if (!parsed.hostname || parsed.protocol !== 'https:' || parsed.username || parsed.password) return null;
        return { label: name, url: parsed.href };
    } catch { return null; }
}

export function profileLinkKey(href: string) {
    try {
        const url = new URL(href);
        return url.origin + url.pathname.replace(/\/+$/, '') + url.search + url.hash;
    } catch { return href; }
}

function unique(links: ProfileSocialLink[]) {
    const seen = new Set<string>();
    return links.filter(link => {
        const key = profileLinkKey(link.url);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
    });
}

export function normalizeProfileSocialLinks(value: unknown): ProfileSocialLink[] {
    if (!Array.isArray(value)) return [];
    return unique(value.slice(0, 40).flatMap(entry => {
        if (!entry || typeof entry !== 'object') return [];
        const record = entry as Record<string, unknown>;
        const link = linkFrom(record.label, record.url);
        return link ? [link] : [];
    })).slice(0, maxExtraProfileLinks);
}

/** Undefined means an older form didn't submit the editor, not that it removed all links. */
export function readProfileSocialLinks(form: FormData): ProfileSocialLink[] | undefined {
    if (!form.has('profileSocialLinksEdited')) return undefined;
    const labels = form.getAll('profileSocialLabel');
    const urls = form.getAll('profileSocialUrl');
    if (labels.length !== urls.length || labels.length > maxExtraProfileLinks) throw new Error('Invalid profile social links.');
    return unique(labels.flatMap((label, index) => {
        const url = urls[index];
        if (typeof label === 'string' && typeof url === 'string' && !label.trim() && !url.trim()) return [];
        const link = linkFrom(label, url);
        if (!link) throw new Error('Each social link needs a name and a valid HTTPS URL.');
        return [link];
    }));
}
