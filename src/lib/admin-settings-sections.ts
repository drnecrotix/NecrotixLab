const sectionIds = ['identity', 'appearance', 'contact', 'social', 'regional', 'access', 'workspace'] as const;

export type SectionId = typeof sectionIds[number];

export function normalizeSettingsSection(value: unknown): SectionId {
    return sectionIds.find((section) => section === value) ?? 'identity';
}

export type SettingsSaveResult = { status: 'error' | 'success'; message: string; field?: string };

export const settingsDirectory = [
    { id: 'identity', label: 'Identity', group: 'Website', keywords: 'name description browser favicon icon' },
    { id: 'appearance', label: 'Appearance', group: 'Website', keywords: 'theme dark night day light accent color colour' },
    { id: 'regional', label: 'Regional', group: 'Website', keywords: 'locale language timezone time zone' },
    { id: 'contact', label: 'Contact', group: 'Connections', keywords: 'email inbox recipient phone website location viber whatsapp messenger' },
    { id: 'social', label: 'Social profiles', group: 'Connections', keywords: 'github linkedin instagram x twitter discord spotify more info' },
    { id: 'access', label: 'Page availability', group: 'Publishing', keywords: 'visibility public private off podcast journal gallery wiki store projects journey resume' },
    { id: 'workspace', label: 'Workspace', group: 'This browser', keywords: 'admin preferences comfortable compact density traffic refresh' },
] as const satisfies readonly { id: SectionId; label: string; group: string; keywords: string }[];

export function settingsSectionHref(id: SectionId) {
    return `/admin/settings?section=${id}`;
}
