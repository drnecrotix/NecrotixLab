import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { getManagedPageAccessSettings, isManagedPagePublic, requireManagedPageAccess } from '@/lib/page-access';
import { FeatureInDevelopment } from '@/components/layout/FeatureInDevelopment';
import { loadPodcastSettings, loadPodcastEpisodes } from '@/lib/podcast-server';
import { getPublicSiteUrl } from '@/lib/social-metadata';
import { podcastEpisodeDestination } from '@/lib/podcast-content';
import { PodcastPlayer } from '@/components/podcast/PodcastPlayer';

export const dynamic = 'force-dynamic';

async function load(slug: string) {
    const settings = await loadPodcastSettings();
    const episode = (await loadPodcastEpisodes()).find(e => e.slug === slug);
    return episode ? { settings, episode } : null;
}

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const access = await getManagedPageAccessSettings();
    if (!isManagedPagePublic(access, 'podcast')) return { robots: { index: false, follow: false } };
    const data = await load((await params).slug);
    if (!data) return { robots: { index: false, follow: false } };
    const { episode, settings } = data;
    const canonical = getPublicSiteUrl() + '/podcast/' + episode.slug;
    const cover = episode.cover || settings.cover;
    return { title: episode.title, description: episode.description.slice(0, 220), alternates: { canonical }, openGraph: { type: 'website', title: episode.title, description: episode.description.slice(0, 220), url: canonical, images: cover ? [cover] : undefined } };
}

export default async function EpisodePage({ params }: Props) {
    const podcastPublic = isManagedPagePublic(await getManagedPageAccessSettings(), 'podcast');
    if (!podcastPublic && !await requireManagedPageAccess('podcast')) return <FeatureInDevelopment />;
    const data = await load((await params).slug);
    if (!data) notFound();
    const { settings, episode } = data;
    const cover = episode.cover || settings.cover;
    const destination = podcastEpisodeDestination(episode);
    const url = getPublicSiteUrl() + '/podcast/' + episode.slug;
    const schema = { '@context': 'https://schema.org', '@type': 'PodcastEpisode', name: episode.title, description: episode.description, url, datePublished: episode.date || undefined, partOfSeries: { '@type': 'PodcastSeries', name: settings.title, url: getPublicSiteUrl() + '/podcast' }, associatedMedia: settings.layout === 'catalog' && episode.audio ? { '@type': 'MediaObject', contentUrl: episode.audio } : undefined };
    return <main className="min-h-screen bg-background px-5 pb-24 pt-28 text-foreground sm:px-8 md:pt-36"><article className="mx-auto max-w-3xl space-y-8">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
        <Link href="/podcast" className="text-sm text-muted-foreground hover:underline">← All episodes</Link>
        <header className="space-y-4"><p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">{[settings.title, episode.category, episode.date, episode.duration].filter(Boolean).join(' · ')}</p><h1 className="break-words text-4xl font-semibold tracking-tight sm:text-6xl">{episode.title}</h1>{cover && <Image src={cover} alt="" width={720} height={405} unoptimized className="max-h-80 w-full rounded-2xl object-cover" />}</header>
        {settings.layout === 'catalog' && (episode.audio || episode.spotify || episode.youtube) && <PodcastPlayer {...episode} cover={cover} series={settings.title} persistent={podcastPublic} />}
        {destination && (settings.layout === 'external' || episode.externalUrl) && <a className="inline-flex min-h-11 items-center rounded-lg border border-foreground/20 px-4 font-semibold" href={destination.url} target="_blank" rel="noopener noreferrer">{destination.label}</a>}
        <section className="space-y-3"><h2 className="text-2xl font-semibold">Show notes</h2><p className="whitespace-pre-wrap break-words leading-relaxed text-muted-foreground">{episode.description}</p></section>
        {episode.transcript && <details className="rounded-xl border border-foreground/10 p-5"><summary className="cursor-pointer font-semibold">Transcript</summary><p className="mt-5 whitespace-pre-wrap break-words text-sm leading-relaxed text-muted-foreground">{episode.transcript}</p></details>}
        <Link href="/contact" className="text-sm underline">Suggest a topic</Link>
    </article></main>;
}
