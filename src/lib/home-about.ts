export type HomepagePartner = { name: string; kind: 'client' | 'partner'; href: string; logo: string };
export type HomepageAbout = { enabled: boolean; copyBg: string; copyEn: string; backgroundBg: string; backgroundEn: string; portrait: string; signature: string; partners: HomepagePartner[] };

export const maxHomepagePartners = 6;
export const defaultHomepageAbout: HomepageAbout = { enabled: true, copyBg: '', copyEn: '', backgroundBg: '', backgroundEn: '', portrait: '', signature: '', partners: [] };

const invalid = /[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u;

function string(value: unknown, limit: number) {
    return typeof value === 'string' && !invalid.test(value) ? value.trim().slice(0, limit) : '';
}

export function safeAboutUrl(value: unknown) {
    const raw = typeof value === 'string' ? value.trim() : '';
    if (!raw || raw.length > 1024 || invalid.test(raw) || /[\s\\]/u.test(raw)) return '';
    if (raw.startsWith('/') && !raw.startsWith('//')) return raw;
    if (!/^https:\/\//i.test(raw)) return '';
    try {
        const url = new URL(raw);
        return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
    } catch { return ''; }
}

function copy(value: unknown) {
    return typeof value === 'string' ? string(value.replace(/[\t\r\n]+/gu, ' '), 440) : '';
}

function normalizePartners(value: unknown): HomepagePartner[] {
    if (!Array.isArray(value)) return [];
    const seen = new Set<string>();
    return value.slice(0, 40).flatMap<HomepagePartner>(entry => {
        if (!entry || typeof entry !== 'object') return [];
        const record = entry as Record<string, unknown>;
        const name = string(record.name, 80);
        if (!name || (record.kind !== 'client' && record.kind !== 'partner')) return [];
        const key = name.toLowerCase();
        if (seen.has(key)) return [];
        seen.add(key);
        return [{ name, kind: record.kind, href: safeAboutUrl(record.href), logo: safeAboutUrl(record.logo) }];
    }).slice(0, maxHomepagePartners);
}

export function normalizeHomepageAbout(value: unknown): HomepageAbout {
    const source = value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
    return {
        enabled: source.enabled !== false,
        copyBg: copy(source.copyBg),
        copyEn: copy(source.copyEn),
        backgroundBg: copy(source.backgroundBg),
        backgroundEn: copy(source.backgroundEn),
        portrait: safeAboutUrl(source.portrait),
        signature: safeAboutUrl(source.signature),
        partners: normalizePartners(source.partners),
    };
}

export function readHomepageAbout(form: FormData): HomepageAbout | undefined {
    if (!form.has('homepageAboutEdited')) return undefined;
    const field = (key: string, limit: number) => {
        const value = form.get(key);
        if (value === null) return '';
        if (typeof value !== 'string' || value.length > limit || invalid.test(value)) throw new Error('Invalid About field: ' + key);
        return value.trim();
    };
    const url = (key: string) => {
        const value = field(key, 1024);
        const safe = safeAboutUrl(value);
        if (value && !safe) throw new Error('About links and images must use a local path or a valid HTTPS URL.');
        return safe;
    };

    const partners = Array.from({ length: maxHomepagePartners }, (_, i) => {
        const name = field('aboutPartnerName' + i, 80);
        const kind = field('aboutPartnerKind' + i, 12);
        const href = url('aboutPartnerHref' + i);
        const logo = url('aboutPartnerLogo' + i);
        if (!name && (href || logo)) throw new Error('Add a name for every client or partner.');
        if (name && kind !== 'client' && kind !== 'partner') throw new Error('Select Client or Partner.');
        return { name, kind, href, logo };
    });

    const bio = (key: string) => {
        const value = form.get(key);
        if (value === null) return '';
        if (typeof value !== 'string' || value.length > 440 || invalid.test(value.replace(/[\t\r\n]+/gu, ' '))) {
            throw new Error('Invalid About introduction.');
        }
        return copy(value);
    };

    return normalizeHomepageAbout({
        enabled: form.get('aboutEnabled') === 'on',
        copyBg: bio('aboutCopyBg'),
        copyEn: bio('aboutCopyEn'),
        backgroundBg: bio('aboutBackgroundBg'),
        backgroundEn: bio('aboutBackgroundEn'),
        portrait: url('aboutPortrait'),
        signature: url('aboutSignature'),
        partners,
    });
}

export function homePartnerLogos(about: HomepageAbout, journeyConfig: unknown, demoSources: string[]): HomepagePartner[] {
    const source = journeyConfig && typeof journeyConfig === 'object' && !Array.isArray(journeyConfig)
        ? journeyConfig as Record<string, unknown> : {};
    const configured = source.pageEnabled !== false && source.showMarquee !== false && Array.isArray(source.partnerLogos)
        ? source.partnerLogos.flatMap(entry => {
            if (!entry || typeof entry !== 'object' || entry.enabled === false || demoSources.includes(entry.src)) return [];
            const logo = safeAboutUrl(entry.src);
            return logo ? [{ name: entry.name, kind: 'partner', href: entry.href, logo }] : [];
        }) : [];
    return normalizePartners([...about.partners.filter(partner => partner.kind === 'partner'), ...configured]);
}
