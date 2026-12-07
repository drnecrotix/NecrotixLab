export type HomeProjectFeature = {
    slug: string;
    proofEnabled: boolean;
    audienceEn: string;
    problemEn: string;
    roleEn: string;
    audienceBg: string;
    problemBg: string;
    roleBg: string;
};

const fields = ['audienceEn', 'problemEn', 'roleEn', 'audienceBg', 'problemBg', 'roleBg'] as const;
const slugPattern = /^[\p{L}\p{N}]+(?:[-_][\p{L}\p{N}]+)*$/u;
export function normalizeHomeProjectFeature(value: unknown): HomeProjectFeature {
    const data = value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
    const raw = typeof data.slug === 'string' ? data.slug.trim().slice(0, 160) : '';
    const copy = (key: typeof fields[number]) => typeof data[key] === 'string' ? data[key].replace(/\s+/gu, ' ').trim().slice(0, 190) : '';
    return {
        slug: slugPattern.test(raw) ? raw : '',
        proofEnabled: data.proofEnabled === true,
        audienceEn: copy('audienceEn'), problemEn: copy('problemEn'), roleEn: copy('roleEn'),
        audienceBg: copy('audienceBg'), problemBg: copy('problemBg'), roleBg: copy('roleBg'),
    };
}

export function readHomeProjectFeature(form: FormData) {
    if (!form.has('homeProjectFeatureEdited')) return undefined;
    const slug = String(form.get('homeFeaturedProjectSlug') ?? '').trim();
    if (slug && (slug.length > 160 || !slugPattern.test(slug))) throw new Error('Use a valid featured project slug.');
    return normalizeHomeProjectFeature({
        slug, proofEnabled: form.get('homeProjectsProofEnabled') === 'on',
        ...Object.fromEntries(fields.map(key => [key, form.get('homeFeature' + key)])),
    });
}

type Candidate = { slug: string; title: string; status: string };
export function selectFeaturedProjects<T extends Candidate>(items: readonly T[], slug: string, limit: number): T[] {
    const publicItems = items.filter(item => item.slug && item.title && ['completed', 'ongoing'].includes(item.status));
    const first = publicItems.find(item => item.slug === slug)
        ?? publicItems.find(item => item.status === 'completed')
        ?? publicItems[0];
    return first ? [first, ...publicItems.filter(item => item !== first)].slice(0, Math.min(3, limit)) : [];
}
