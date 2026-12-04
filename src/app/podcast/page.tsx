import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { getManagedPageAccessSettings, isManagedPagePublic, requireManagedPageAccess } from '@/lib/page-access';
import { FeatureInDevelopment } from '@/components/layout/FeatureInDevelopment';
import { loadPodcastSettings, loadPodcastEpisodes } from '@/lib/podcast-server';
import { getPublicSiteUrl } from '@/lib/social-metadata';
import { ArrowUpRight, Headphones, Play, Search } from 'lucide-react';
import { podcastCatalog } from '@/lib/podcast-catalog';
import { PodcastEpisodePlay } from '@/components/podcast/PodcastEpisodePlay';

export const dynamic = 'force-dynamic';

const episodeDate = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' });

export async function generateMetadata(): Promise<Metadata> {
    const access = await getManagedPageAccessSettings();
    if (!isManagedPagePublic(access, 'podcast')) return { robots: { index: false, follow: false } };
    const settings = await loadPodcastSettings();
    const canonical = getPublicSiteUrl() + '/podcast';
    return { title: settings.title, description: settings.description, alternates: { canonical }, openGraph: { title: settings.title, description: settings.description, url: canonical, type: 'website', images: settings.cover ? [settings.cover] : undefined } };
}

export default async function PodcastPage({ searchParams }: { searchParams: Promise<{ q?: string; category?: string; sort?: string }> }) {
    const podcastPublic = isManagedPagePublic(await getManagedPageAccessSettings(), 'podcast');
    if (!podcastPublic && !await requireManagedPageAccess('podcast')) return <FeatureInDevelopment />;
    const [settings, episodes, params] = await Promise.all([loadPodcastSettings(), loadPodcastEpisodes(), searchParams]);
    const first = episodes.find(episode => episode.featured) || episodes[0];
    const { query, categories, category, sort, matches } = podcastCatalog(episodes, params);
    const platforms = [['Spotify', settings.spotify], ['YouTube', settings.youtube], ['Apple Podcasts', settings.apple], ['RSS', settings.rss]].filter(([, url]) => url);
    const schema = { '@context': 'https://schema.org', '@type': 'PodcastSeries', name: settings.title, description: settings.description, url: getPublicSiteUrl() + '/podcast', author: { '@type': 'Person', name: settings.host } };

    return (
        <main className="min-h-screen bg-background px-5 pb-20 pt-24 text-foreground sm:px-8 lg:pt-32">
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
            <div className="mx-auto max-w-[74rem]">
                <header className="grid items-end gap-6 pb-8 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-8 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-11 lg:pb-10">
                    {settings.cover ? <Image src={settings.cover} alt="" width={480} height={480} unoptimized priority className="aspect-square w-36 rounded-md object-cover sm:w-full" /> :
                        <div aria-hidden="true" className="grid aspect-square w-36 place-items-center rounded-md border border-foreground/10 bg-foreground/5 text-muted-foreground sm:w-full">
                            <Headphones className="size-12" strokeWidth={1} />
                        </div>}
                    <div className="min-w-0">
                        <p className="text-sm font-medium text-muted-foreground">Podcast <span aria-hidden="true">·</span> {settings.host}</p>
                        <h1 className="mt-2 break-words text-[clamp(2.5rem,7vw,5.75rem)] font-bold leading-[0.98] tracking-[-0.06em]">{settings.title}</h1>
                        <p className="mt-4 max-w-[60ch] whitespace-pre-line break-words text-base leading-relaxed text-muted-foreground line-clamp-3">{settings.description}</p>
                        {first && <div className="mt-6 flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
                            {podcastPublic && first.audio ?
                                <PodcastEpisodePlay track={{ slug: first.slug, title: first.title, audio: first.audio, cover: first.cover || settings.cover, series: settings.title }} label={first.featured ? 'Play featured episode' : 'Play latest episode'} /> :
                                <Link href={'/podcast/' + first.slug} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-semibold text-background focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-foreground">
                                    {first.featured ? 'Featured episode' : 'Latest episode'}
                                </Link>}
                            <Link href={'/podcast/' + first.slug} className="min-w-0 break-words text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">{first.title}</Link>
                        </div>}
                    </div>
                </header>

                <div className="grid gap-12 border-t border-foreground/15 lg:grid-cols-[minmax(0,1fr)_16rem] lg:gap-12">
                    <section id="episodes" aria-labelledby="episodes-title" className="min-w-0 scroll-mt-24 pt-7 sm:pt-9">
                        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                            <h2 id="episodes-title" className="text-2xl font-semibold tracking-tight sm:text-3xl">Episodes</h2>
                            {episodes.length > 0 && <p className="text-sm text-muted-foreground">{matches.length}{matches.length !== episodes.length && ' of ' + episodes.length}</p>}
                        </div>
                        {episodes.length > 1 && <form className="my-5 flex flex-wrap items-center gap-2" role="search" aria-label="Filter episodes" action="/podcast#episodes">
                            <label className="relative min-w-0 basis-full sm:flex-1 sm:basis-48">
                                <span className="sr-only">Search episodes</span>
                                <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-3.5 size-4 text-muted-foreground" />
                                <input name="q" type="search" maxLength={200} defaultValue={query} placeholder="Search episodes" className="h-11 w-full rounded-md border border-foreground/20 bg-background pl-9 pr-3 text-base" />
                            </label>
                            {categories.length > 1 && <select name="category" aria-label="Category" defaultValue={category} className="h-11 max-w-full rounded-md border border-foreground/20 bg-background px-2 text-sm sm:max-w-44">
                                <option value="">All categories</option>
                                {categories.map(value => <option key={value} value={value}>{value}</option>)}
                            </select>}
                            <select name="sort" aria-label="Episode order" defaultValue={sort} className="h-11 rounded-md border border-foreground/20 bg-background px-2 text-sm">
                                <option value="newest">Newest first</option>
                                <option value="oldest">Oldest first</option>
                            </select>
                            <button className="min-h-11 rounded-md border border-foreground/20 px-3 text-sm font-medium hover:bg-foreground/5">Apply</button>
                        </form>}
                        {matches.length > 0 ? <ul role="list" className="mt-3 divide-y divide-foreground/10 border-y border-foreground/10">
                            {matches.map(episode => {
                                const episodeCover = episode.cover || settings.cover;
                                const href = '/podcast/' + episode.slug;
                                const mayPlay = podcastPublic && episode.audio;
                                const external = episode.spotify || (episode.youtube ? 'https://www.youtube.com/watch?v=' + episode.youtube : '');
                                return <li key={episode.slug} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 py-4 sm:gap-x-5 sm:py-5">
                                    {episodeCover ? <Image src={episodeCover} alt="" width={128} height={128} unoptimized className="aspect-square w-12 rounded-sm object-cover sm:w-16" /> :
                                        <span aria-hidden="true" className="grid aspect-square w-12 place-items-center rounded-sm bg-foreground/5 text-muted-foreground sm:w-16"><Headphones className="size-5" /></span>}
                                    <div className="min-w-0">
                                        <p className="break-words text-xs text-muted-foreground">{[episode.date ? episodeDate.format(new Date(episode.date)) : '', episode.duration, episode.category].filter(Boolean).join(' · ')}</p>
                                        <h3 className="mt-1 break-words text-base font-semibold leading-snug sm:text-lg"><Link href={href} className="underline-offset-4 hover:underline focus-visible:underline">{episode.title}</Link></h3>
                                        {episode.description && <p className="mt-1 line-clamp-1 break-words text-sm leading-relaxed text-muted-foreground sm:line-clamp-2">{episode.description}</p>}
                                    </div>
                                    {mayPlay ? <PodcastEpisodePlay compact track={{ slug: episode.slug, title: episode.title, audio: episode.audio, cover: episodeCover, series: settings.title }} /> :
                                        external && podcastPublic ? <a href={external} target="_blank" rel="noopener noreferrer" title={episode.spotify ? 'Listen on Spotify' : 'Watch on YouTube'} aria-label={'Open ' + episode.title + (episode.spotify ? ' in Spotify' : ' on YouTube')} className="grid size-11 place-items-center rounded-full border border-foreground/20 hover:bg-foreground/5"><ArrowUpRight aria-hidden="true" className="size-4" /></a> :
                                            episode.audio ? <Link href={href} aria-label={'Open episode: ' + episode.title} className="grid size-11 place-items-center rounded-full border border-foreground/20 hover:bg-foreground/5"><Play aria-hidden="true" className="size-4" /></Link> : null}
                                </li>;
                            })}
                        </ul> : <div className="mt-4 border-y border-foreground/10 py-6">
                            <p className="font-medium">{episodes.length ? 'No matching episodes' : 'The first episode is coming soon'}</p>
                            {episodes.length > 0 ? <Link href="/podcast#episodes" className="mt-2 inline-flex min-h-11 items-center text-sm underline underline-offset-4">Clear filters</Link> :
                                <p className="mt-2 text-sm text-muted-foreground">Published episodes will appear here.</p>}
                        </div>}
                    </section>
                    <aside aria-labelledby="show-info" className="min-w-0 border-t border-foreground/15 pt-7 lg:border-0 lg:pt-9">
                        <h2 id="show-info" className="text-lg font-semibold">About the show</h2>
                        <p className="mt-3 whitespace-pre-line break-words text-sm leading-relaxed text-muted-foreground">{settings.description.length > 200 ? settings.description : 'Hosted by ' + settings.host}</p>
                        {platforms.length > 0 && <nav aria-label="Listen on other platforms" className="mt-5 border-t border-foreground/10 pt-5">
                            <h3 className="text-sm font-semibold">Available on</h3>
                            <ul role="list" className="mt-2 divide-y divide-foreground/10">
                                {platforms.map(([label, url]) => <li key={label}><a href={url} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center justify-between gap-2 text-sm underline-offset-4 hover:underline">{label}<ArrowUpRight aria-hidden="true" className="size-4 text-muted-foreground" /></a></li>)}
                            </ul>
                        </nav>}
                        <Link href="/contact" className="mt-5 inline-flex min-h-11 items-center text-sm underline underline-offset-4">Suggest a topic</Link>
                    </aside>
                </div>

                {settings.threadsBannerEnabled && settings.threadsUrl && <aside aria-label="Threads" className="mt-12 flex flex-wrap items-center gap-5 border-y border-foreground/15 py-6">
                    {settings.threadsBannerImage && <Image src={settings.threadsBannerImage} alt="" width={160} height={112} unoptimized className="aspect-[10/7] w-20 rounded-sm object-cover" />}
                    <div className="min-w-0 flex-1 basis-52">
                        <p className="text-xs font-medium text-muted-foreground">Threads</p>
                        <h2 className="mt-1 break-words text-lg font-semibold">{settings.threadsBannerTitle}</h2>
                        <p className="mt-1 whitespace-pre-line break-words text-sm text-muted-foreground">{settings.threadsBannerDescription}</p>
                    </div>
                    <a href={settings.threadsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold underline underline-offset-4">
                        <span className="break-words">{settings.threadsBannerCta}</span><ArrowUpRight aria-hidden="true" className="size-4 shrink-0" />
                    </a>
                </aside>}
            </div>
        </main>
    );
}
