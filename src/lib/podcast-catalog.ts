export type PodcastCatalogEntry = {
    title: string;
    description: string;
    category: string;
    date: string;
    updatedAt: Date;
};

export function podcastCatalog<T extends PodcastCatalogEntry>(
    episodes: readonly T[],
    params: { q?: unknown; category?: unknown; sort?: unknown },
) {
    const query = typeof params.q === 'string' ? params.q.trim().slice(0, 200) : '';
    const categories = [...new Set(episodes.map(episode => episode.category).filter(Boolean))].sort();
    const category = typeof params.category === 'string' && categories.includes(params.category) ? params.category : '';
    const sort = params.sort === 'oldest' ? 'oldest' : 'newest';
    const term = query.toLowerCase();
    const matches = episodes.filter(episode => (!category || episode.category === category)
        && (!term || [episode.title, episode.description, episode.category].some(value => value.toLowerCase().includes(term))));
    if (sort === 'oldest') matches.sort((a, b) => {
        if (Boolean(a.date) !== Boolean(b.date)) return a.date ? -1 : 1;
        return a.date.localeCompare(b.date) || a.updatedAt.getTime() - b.updatedAt.getTime();
    });
    return { query, categories, category, sort, matches };
}
