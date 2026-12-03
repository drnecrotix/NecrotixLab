import 'server-only';
import { prisma } from '@/lib/prisma';
import { normalizePodcastSettings, normalizePodcastEpisode, PODCAST_CONFIG_SLUG, PODCAST_EPISODE_PREFIX, podcastEpisodeSlug, podcastIsPublished } from '@/lib/podcast-content';

export async function loadPodcastSettings() {
    const page = await prisma.page.findUnique({ where: { slug: PODCAST_CONFIG_SLUG }, select: { content: true } });
    return normalizePodcastSettings(page?.content);
}

export async function loadPodcastEpisodes(publicOnly = true) {
    const rows = await prisma.page.findMany({
        where: { slug: { startsWith: PODCAST_EPISODE_PREFIX }, status: 'DRAFT' },
        select: { slug: true, content: true, updatedAt: true },
        orderBy: { updatedAt: 'desc' },
    });
    return rows.map((row) => ({
        slug: podcastEpisodeSlug(row.slug.slice(PODCAST_EPISODE_PREFIX.length)),
        updatedAt: row.updatedAt,
        ...normalizePodcastEpisode(row.content),
    })).filter((episode) => episode.slug && (!publicOnly || podcastIsPublished(episode)))
        .sort((a, b) => b.date.localeCompare(a.date) || b.updatedAt.getTime() - a.updatedAt.getTime());
}
