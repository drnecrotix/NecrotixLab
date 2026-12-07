import { entryIsPublic, normalizeJourneyEntryState } from './journey-entry-state';

type HomeBackgroundRow = { title: string; place: string; start: string; end?: string; ongoing: boolean };
const relevantTools = ['gcode-editor', 'dxf-inspector', 'exif-tool'];
const record = (value: unknown) => value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown> : {};
const text = (value: unknown) => typeof value === 'string' ? value.trim().slice(0, 130) : '';

export function visibleHomepageToolSlugs(value: unknown): string[] {
    const source = record(value);
    if (source.installed !== true || ('active' in source && source.active !== true) || !Array.isArray(source.tools)) return [];
    const entries = source.tools.map(record);
    return relevantTools.filter(id => {
        const tool = entries.find(entry => entry.id === id);
        return Boolean(tool && tool.enabled === true && tool.visible !== false && tool.comingSoon !== true
            && (!tool.href || tool.href === '/tools/' + id));
    });
}

export function publicHomepageBackground(config: unknown, flags: unknown): { experience: HomeBackgroundRow[]; education: HomeBackgroundRow[] } {
    const source = record(config);
    if (!config || source.pageEnabled === false) return { experience: [], education: [] };
    const state = normalizeJourneyEntryState(flags);
    const entries = (key: 'experience' | 'education', value: unknown): HomeBackgroundRow[] =>
        (Array.isArray(value) ? value : []).map(record).flatMap(entry => {
            const id = text(entry.id);
            if (!id || !entryIsPublic(state, key, id)) return [];
            const title = key === 'experience' ? text(entry.position) : [text(entry.degree), text(entry.major)].filter(Boolean).join(' · ');
            const place = key === 'experience' ? text(entry.company) : text(entry.institution);
            if (!title || !place) return [];
            return [{ title, place, start: text(entry.startDate), end: text(entry.endDate), ongoing: entry.isOngoing === true }];
        });
    return {
        experience: source.showExperience !== false ? entries('experience', source.experienceEntries).slice(0, 4) : [],
        education: source.showEducation !== false ? entries('education', source.educationEntries).slice(0, 3) : [],
    };
}
