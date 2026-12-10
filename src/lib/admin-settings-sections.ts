const sectionIds = ['identity', 'appearance', 'contact', 'social', 'regional', 'access', 'workspace'] as const;

export type SectionId = typeof sectionIds[number];

export function normalizeSettingsSection(value: unknown): SectionId {
    return sectionIds.find((section) => section === value) ?? 'identity';
}
