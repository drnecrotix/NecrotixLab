const context = 'https://schema.org';

type CreatorInput = {
    siteUrl: string;
    name: string;
    aliases: string[];
    description?: string;
    image?: string;
    profiles: string[];
};

function unique(values: string[]) {
    return [...new Set(values.map((value) => value.trim()).filter(Boolean))];
}

function authorKey(value: string) {
    return value.normalize('NFKC').toLowerCase().replace(/[.\s_-]+/g, '');
}

export function creatorPerson({ siteUrl, name, aliases, description, image, profiles }: CreatorInput) {
    const url = new URL('/wiki', siteUrl).href;
    return {
        '@type': 'Person' as const,
        '@id': `${url}#person`,
        url,
        name: name.trim(),
        alternateName: unique(aliases).filter((alias) => alias.toLowerCase() !== name.trim().toLowerCase()),
        description: description || undefined,
        image,
        sameAs: unique(profiles.flatMap((profile) => {
            try {
                const url = new URL(profile);
                return url.protocol === 'https:' && !url.username && !url.password ? [url.href] : [];
            } catch {
                return [];
            }
        })),
    };
}

type Creator = ReturnType<typeof creatorPerson>;
export type CreatorNames = Pick<Creator, 'name' | 'alternateName'>;

export function isCreatorByline(name: string, creator: CreatorNames | null) {
    const key = authorKey(name);
    return Boolean(key && creator && [creator.name, ...creator.alternateName].some((alias) => authorKey(alias) === key));
}

export function journalAuthor(name: string, creator: Creator | null) {
    const byline = name.trim();
    if (!byline) return undefined;
    if (creator && isCreatorByline(byline, creator)) {
        return { '@type': creator['@type'], '@id': creator['@id'], name: byline, url: creator.url };
    }
    return { '@type': 'Person' as const, name: byline };
}

export function creatorProfilePage(url: string, title: string, person: Creator, dateModified?: string) {
    return {
        '@context': context,
        '@type': 'ProfilePage',
        '@id': `${url}#profile`,
        url,
        name: title,
        dateModified,
        mainEntity: person,
    };
}

export function serializeStructuredData(value: object) {
    return JSON.stringify(value).replace(/</g, '\\u003c');
}
