const relevantTools = ['gcode-editor', 'dxf-inspector', 'exif-tool'];
const record = (value: unknown) => value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown> : {};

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
