import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { getManagedPageAccessSettings, isManagedPagePublic, requireManagedPageAccess } from '@/lib/page-access';
import { FeatureInDevelopment } from '@/components/layout/FeatureInDevelopment';
import { loadPodcastSettings, loadPodcastEpisodes } from '@/lib/podcast-server';
import { getPublicSiteUrl } from '@/lib/social-metadata';
import { ArrowDown, ArrowRight, ArrowUpRight, Headphones, Search } from 'lucide-react';
import { PodcastPlayer } from '@/components/podcast/PodcastPlayer';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
    const access = await getManagedPageAccessSettings();
    if (!isManagedPagePublic(access, 'podcast')) return { robots: { index: false, follow: false } };
    const settings = await loadPodcastSettings();
    const canonical = getPublicSiteUrl() + '/podcast';
    return { title: settings.title, description: settings.description, alternates: { canonical }, openGraph: { title: settings.title, description: settings.description, url: canonical, type: 'website', images: settings.cover ? [settings.cover] : undefined } };
}

export default async function PodcastPage({ searchParams }: { searchParams: Promise<{ q?: string; category?: string }> }) {
    const podcastPublic = isManagedPagePublic(await getManagedPageAccessSettings(), 'podcast');
    if (!podcastPublic && !await requireManagedPageAccess('podcast')) return <FeatureInDevelopment />;
    const [settings, episodes, params] = await Promise.all([loadPodcastSettings(), loadPodcastEpisodes(), searchParams]);
    const latest = episodes.find(e => e.featured) || episodes[0];
    const query = typeof params.q === 'string' ? params.q.slice(0, 200) : '';
    const category = typeof params.category === 'string' ? params.category.slice(0, 80) : '';
    const categories = [...new Set(episodes.map(e => e.category).filter(Boolean))].sort();
    const filtered = episodes.filter(e => (!category || e.category === category) && (!query || (e.title + ' ' + e.description + ' ' + e.category).toLowerCase().includes(query.toLowerCase())));
    const platforms = [['Spotify', settings.spotify], ['YouTube', settings.youtube], ['Apple Podcasts', settings.apple], ['RSS', settings.rss]];
    const schema = { '@context': 'https://schema.org', '@type': 'PodcastSeries', name: settings.title, description: settings.description, url: getPublicSiteUrl() + '/podcast', author: { '@type': 'Person', name: settings.host } };
    const featuredCover = latest?.cover || settings.cover;
    const episodeCount = episodes.length;
    return (
        <main className="min-h-screen bg-background px-4 pb-20 pt-24 text-foreground sm:px-8 md:pt-32">
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
            <div className="mx-auto max-w-6xl space-y-12 sm:space-y-16">
                <header className="relative isolate overflow-hidden rounded-[2rem] border border-white/10 bg-[#15121e] text-white">
                    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,#46315f_0%,transparent_60%)]" />
                    <div className="grid items-center gap-8 p-6 sm:p-10 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-16 lg:p-14">
                        <div className="min-w-0">
                            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-violet-200"><Headphones aria-hidden="true" className="h-4 w-4 shrink-0" /> NecrotixLab Podcast</p>
                            <h1 className="mt-4 break-words text-4xl font-semibold leading-[1.05] tracking-tight sm:text-6xl">{settings.title}</h1>
                            {settings.host && <p className="mt-3 break-words text-sm text-violet-200">Hosted by {settings.host}</p>}
                            {settings.description && <p className="mt-4 max-w-xl whitespace-pre-line break-words leading-relaxed text-zinc-300">{settings.description}</p>}
                            <div className="mt-6 flex flex-wrap items-center gap-3">
                                {latest && <a href="#featured" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-violet-200 px-5 py-2.5 text-sm font-semibold text-[#201629] hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-200">
                                    <Headphones aria-hidden="true" className="h-4 w-4" /> {latest.featured ? 'Featured episode' : 'Latest episode'}
                                </a>}
                                {episodeCount > 0 && <a href="#episodes" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/25 px-5 py-2.5 text-sm font-medium hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-200">
                                    Browse episodes <ArrowDown aria-hidden="true" className="h-4 w-4" />
                                </a>}
                            </div>
                            {platforms.some(([, url]) => url) && <nav aria-label="Podcast platforms" className="mt-5 flex flex-wrap gap-x-4 gap-y-1">
                                {platforms.filter(([, url]) => url).map(([label, url]) => <a key={label} href={url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1 text-sm text-zinc-200 underline decoration-white/35 underline-offset-4 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-200">
                                    {label}<ArrowUpRight aria-hidden="true" className="h-3 w-3" />
                                </a>)}
                            </nav>}
                        </div>
                        {settings.cover ? <Image src={settings.cover} alt="" width={448} height={448} unoptimized priority className="aspect-square w-full max-w-[12rem] rounded-2xl border border-white/10 object-cover sm:max-w-[19rem] md:justify-self-end lg:max-w-[23rem]" /> :
                            <div aria-hidden="true" className="hidden aspect-square w-full max-w-[23rem] items-center justify-center rounded-2xl border border-white/15 bg-white/5 text-violet-200/80 md:flex md:justify-self-end">
                                <Headphones className="h-20 w-20" strokeWidth={1} />
                            </div>}
                    </div>
                </header>

                {latest ? <section id="featured" aria-labelledby="featured-title" className="scroll-mt-24 rounded-3xl border border-foreground/10 bg-foreground/[0.03] p-5 sm:p-8">
                    <div className="grid items-start gap-5 sm:grid-cols-[112px_minmax(0,1fr)] sm:gap-7">
                        {featuredCover ? <Image src={featuredCover} alt="" width={224} height={224} unoptimized className="aspect-square w-20 rounded-xl object-cover sm:w-28" /> :
                            <div aria-hidden="true" className="grid aspect-square w-20 place-items-center rounded-xl bg-foreground/[0.07] text-muted-foreground sm:w-28"><Headphones className="h-7 w-7" /></div>}
                        <div className="min-w-0 space-y-4">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">{latest.featured ? 'Featured episode' : 'Latest episode'}</p>
                                <h2 id="featured-title" className="mt-2 break-words text-2xl font-semibold tracking-tight sm:text-4xl">{latest.title}</h2>
                                <p className="mt-2 break-words text-sm text-muted-foreground">{[latest.category, latest.date, latest.duration].filter(Boolean).join(' · ')}</p>
                            </div>
                            {latest.description && <p className="line-clamp-3 max-w-2xl whitespace-pre-line break-words leading-relaxed text-muted-foreground">{latest.description}</p>}
                            {(latest.audio || latest.youtube || latest.spotify) && <PodcastPlayer {...latest} cover={featuredCover} series={settings.title} persistent={podcastPublic} />}
                            <Link href={'/podcast/' + latest.slug} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4">
                                Episode details <ArrowRight aria-hidden="true" className="h-4 w-4" />
                            </Link>
                        </div>
                    </div>
                </section> : <section aria-labelledby="coming-soon" className="rounded-3xl border border-foreground/10 bg-foreground/[0.03] p-6 sm:p-8">
                    <h2 id="coming-soon" className="text-xl font-semibold">The first episode is coming soon</h2>
                    <p className="mt-2 text-sm text-muted-foreground">New episodes will appear here when they are published.</p>
                </section>}

                {episodeCount > 0 && <section id="episodes" aria-labelledby="episodes-title" className="scroll-mt-24 space-y-5">
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                        <h2 id="episodes-title" className="text-3xl font-semibold tracking-tight">Episodes</h2>
                        <p className="text-sm text-muted-foreground">{filtered.length} {filtered.length === 1 ? 'episode' : 'episodes'}{filtered.length !== episodeCount && ' of ' + episodeCount}</p>
                    </div>
                    {episodeCount > 1 && <form className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto]" action="/podcast#episodes" role="search" aria-label="Episodes">
                        <label className="relative block min-w-0">
                            <span className="sr-only">Search episodes</span>
                            <Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-muted-foreground" />
                            <input name="q" type="search" maxLength={200} placeholder="Search episodes" defaultValue={query} className="h-11 w-full rounded-xl border border-foreground/20 bg-background pl-10 pr-3 text-base focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2" />
                        </label>
                        {categories.length > 0 && <select name="category" aria-label="Category" defaultValue={category} className="h-11 w-full min-w-0 max-w-full rounded-xl border border-foreground/20 bg-background px-3 text-base focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 sm:max-w-[15rem]">
                            <option value="">All categories</option>
                            {categories.map(c => <option key={c} value={c}>{c}</option>)}
                        </select>}
                        <button className="min-h-11 rounded-xl bg-foreground px-5 text-sm font-semibold text-background hover:opacity-85 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground">Filter</button>
                    </form>}
                    {filtered.length > 0 ? <ul role="list" className="space-y-2.5">
                        {filtered.map(e => {
                            const cover = e.cover || settings.cover;
                            return <li key={e.slug}>
                                <Link href={'/podcast/' + e.slug} className="group grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border border-foreground/10 bg-foreground/[0.02] p-3 transition-colors hover:border-foreground/30 hover:bg-foreground/[0.05] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 sm:gap-5 sm:p-4">
                                    {cover ? <Image src={cover} alt="" width={144} height={144} unoptimized className="aspect-square w-14 rounded-lg object-cover sm:w-[4.5rem]" /> :
                                        <span aria-hidden="true" className="grid aspect-square w-14 place-items-center rounded-lg bg-foreground/[0.07] text-muted-foreground sm:w-[4.5rem]"><Headphones className="h-5 w-5" /></span>}
                                    <div className="min-w-0 space-y-1">
                                        <h3 className="break-words font-semibold leading-snug sm:text-lg">{e.title}</h3>
                                        <p className="break-words text-xs text-muted-foreground sm:text-sm">{[e.category, e.date, e.duration].filter(Boolean).join(' · ')}</p>
                                        {e.description && <p className="hidden truncate text-sm text-muted-foreground sm:block">{e.description}</p>}
                                    </div>
                                    <span aria-hidden="true" className="grid h-8 w-8 place-items-center rounded-full border border-foreground/15 text-muted-foreground group-hover:text-foreground sm:h-10 sm:w-10"><ArrowRight className="h-4 w-4" /></span>
                                </Link>
                            </li>;
                        })}
                    </ul> : <div className="rounded-2xl border border-foreground/10 p-5 text-sm"><p>No episodes match these filters.</p>
                        <Link href="/podcast#episodes" className="mt-2 inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Clear filters</Link>
                    </div>}
                </section>}

                {settings.threadsBannerEnabled && settings.threadsUrl && <aside aria-label="Threads" className="relative isolate overflow-hidden rounded-2xl border border-foreground/15 bg-foreground/[0.03]">
                <div className="grid items-center gap-6 p-6 sm:p-8 md:grid-cols-[1fr_auto]">
                    <div className="min-w-0 space-y-3">
                        <p className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-muted-foreground"><span aria-hidden="true" className="text-xl leading-none">@</span> Threads · Community</p>
                        <h2 className="break-words text-2xl font-semibold sm:text-3xl">{settings.threadsBannerTitle}</h2>
                        <p className="max-w-xl whitespace-pre-line break-words text-sm leading-relaxed text-muted-foreground">{settings.threadsBannerDescription}</p>
                        <a href={settings.threadsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex max-w-full items-center gap-2 rounded-full bg-foreground px-5 py-3 text-sm font-semibold text-background transition hover:opacity-80"><span className="break-words">{settings.threadsBannerCta}</span><span aria-hidden="true">↗</span></a>
                    </div>
                    {settings.threadsBannerImage && <Image src={settings.threadsBannerImage} alt="" width={320} height={180} unoptimized className="aspect-video w-full rounded-xl object-cover md:max-w-[320px]" />}
                </div>
            </aside>}

                <section className="border-t border-foreground/10 pt-8" aria-labelledby="podcast-host">
                    <h2 id="podcast-host" className="text-xl font-semibold">Behind the microphone</h2>
                    {settings.host && <p className="mt-2 break-words text-muted-foreground">{settings.host}</p>}
                    <Link href="/contact" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold underline underline-offset-4">Suggest a topic or get in touch <ArrowRight aria-hidden="true" className="h-4 w-4" /></Link>
                </section>
            </div>
        </main>
    );
}
