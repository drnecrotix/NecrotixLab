import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { getManagedPageAccessSettings, isManagedPagePublic, requireManagedPageAccess } from '@/lib/page-access';
import { FeatureInDevelopment } from '@/components/layout/FeatureInDevelopment';
import { loadPodcastSettings, loadPodcastEpisodes } from '@/lib/podcast-server';
import { DEFAULT_PODCAST_TITLE } from '@/lib/podcast-content';
import { getPublicSiteUrl } from '@/lib/social-metadata';
import { ArrowDown, ArrowRight, ArrowUpRight, ChevronRight, Clock3, Headphones, Search } from 'lucide-react';
import { PodcastPlayer } from '@/components/podcast/PodcastPlayer';
import { PodcastEpisodePlayButton } from '@/components/podcast/PodcastEpisodePlayButton';
import styles from './podcast.module.css';
import { PodcastLaunchPreview } from './PodcastLaunchPreview';

export const dynamic = 'force-dynamic';

function NightArtwork() {
    return (
        <div className={styles.artwork} aria-hidden="true">
            <svg viewBox="0 0 640 480" preserveAspectRatio="xMidYMid slice" fill="none" focusable="false">
                <defs>
                    <radialGradient id="pod-night-glow" cx=".59" cy=".49" r=".51">
                        <stop stopColor="#9b67fa" stopOpacity=".73" />
                        <stop offset=".54" stopColor="#5930a7" stopOpacity=".63" />
                        <stop offset="1" stopColor="#38245e" stopOpacity="0" />
                    </radialGradient>
                    <radialGradient id="pod-night-disc" cx=".72" cy=".28" r=".91">
                        <stop stopColor="#271642" />
                        <stop offset=".74" stopColor="#0d0a1a" />
                        <stop offset="1" stopColor="#100e24" />
                    </radialGradient>
                    <linearGradient id="pod-night-rim" x1="13%" y1="81%" x2="85%" y2="15%">
                        <stop stopColor="#502c98" stopOpacity=".5" />
                        <stop offset=".55" stopColor="#9864eb" />
                        <stop offset=".87" stopColor="#e9ddff" />
                        <stop offset="1" stopColor="#a07bef" stopOpacity=".64" />
                    </linearGradient>
                    <linearGradient id="pod-night-orbit" x1="0%" y1="90%" x2="100%" y2="10%">
                        <stop stopColor="#8162c1" stopOpacity="0" />
                        <stop offset=".4" stopColor="#a887ef" stopOpacity=".54" />
                        <stop offset=".72" stopColor="#e0cfff" stopOpacity=".9" />
                        <stop offset="1" stopColor="#a887ef" stopOpacity="0" />
                    </linearGradient>
                </defs>
                <rect width="640" height="480" fill="url(#pod-night-glow)" />
                <g transform="rotate(-25 366 231)" stroke="url(#pod-night-orbit)">
                    <ellipse cx="366" cy="231" rx="211" ry="78" />
                    <ellipse cx="366" cy="231" rx="243" ry="101" opacity=".56" />
                    <ellipse cx="366" cy="231" rx="276" ry="129" opacity=".35" />
                </g>
                <circle cx="366" cy="231" r="141" fill="url(#pod-night-disc)" stroke="url(#pod-night-rim)" strokeWidth="2" />
                <path d="M296 109a141 141 0 0 1 173 25" stroke="#f0e2ff" strokeOpacity=".74" strokeLinecap="round" />
                <path d="M143 343c74 13 249-46 368-143 22-18 37-35 45-49" stroke="url(#pod-night-orbit)" strokeWidth="1.25" />
                <circle cx="489" cy="217" r="4" fill="#e9d8ff" />
                <circle cx="489" cy="217" r="9" stroke="#e9d8ff" strokeOpacity=".3" />
                <g fill="#e9d8ff">
                    <circle cx="207" cy="115" r="1.4" opacity=".66" />
                    <circle cx="530" cy="84" r="1.6" opacity=".8" />
                    <circle cx="557" cy="292" r="1.3" opacity=".6" />
                    <circle cx="294" cy="392" r="1.3" opacity=".7" />
                </g>
            </svg>
        </div>
    );
}

function EpisodeMeta({ category, date, duration }: { category: string; date: string; duration: string }) {
    if (!category && !date && !duration) return null;
    return <p className={styles.episodeMeta}>
        {category && <span className={styles.category}>{category}</span>}
        {date && <time dateTime={date}>{date}</time>}
        {duration && <span><Clock3 size={13} aria-hidden="true" />{duration}</span>}
    </p>;
}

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
    const platforms = [['Spotify', settings.spotify], ['YouTube', settings.youtube], ['Apple Podcasts', settings.apple], ['RSS feed', settings.rss]].filter(([, url]) => url);
    const hasPlayableEpisodes = podcastPublic && episodes.some(episode => episode.audio);
    const description = settings.description.trim();
    const shortDescription = description.length > 200 ? description.slice(0, 200).replace(/\s+\S*$/, '') + '…' : description;
    const defaultAbout = settings.title === DEFAULT_PODCAST_TITLE
        ? 'Necrotix Night is about what happens when technology leaves the screen and becomes part of everyday life. It follows the questions behind the tools: who gets to shape them, how they change our habits, and what we stop noticing along the way.'
        : '';
    const about = settings.about || defaultAbout;
    const fullDescription = shortDescription !== description ? description : '';
    const schema = { '@context': 'https://schema.org', '@type': 'PodcastSeries', name: settings.title, description: settings.description, url: getPublicSiteUrl() + '/podcast', author: { '@type': 'Person', name: settings.host } };
    const featuredCover = latest?.cover || settings.cover;
    const episodeCount = episodes.length;
    const lead = filtered.find(episode => episode.slug === latest?.slug);
    return (
        <main className={styles.podcastPage + " min-h-screen bg-background px-4 pb-20 pt-24 text-foreground sm:px-8 md:pt-32"}>
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
            <div className="mx-auto max-w-6xl space-y-8 sm:space-y-12">
                <div className={styles.spread}>
                <header className={styles.hero}>
                    <div className={styles.intro}>
                        <div className={styles.seriesLine}>
                            <p>NecrotixLab / Podcast</p>
                            {!latest && <p className={styles.status}>First episode coming soon</p>}
                        </div>
                        <h1 className={styles.title}>
                            {settings.title === DEFAULT_PODCAST_TITLE ? <>Necrotix{' '}<em>Night</em></> : settings.title}
                        </h1>
                        {settings.host && <p className={styles.host}>Hosted by <strong>{settings.host}</strong></p>}
                        {shortDescription && <p className={styles.description}>{shortDescription}</p>}
                        {(about || fullDescription) && <details className={styles.about}>
                            <summary>About the show</summary>
                            {fullDescription && <p>{fullDescription}</p>}
                            {about && <p>{about}</p>}
                        </details>}
                        <div className={styles.actions}>
                            {latest ? <>
                                <a href="#featured" className={styles.primary + ' ' + styles.mobileOnly}>
                                    <Headphones aria-hidden="true" size={17} /> {latest.featured ? 'Featured episode' : 'Latest episode'}
                                </a>
                                <a href="#episodes" className={styles.secondary + ' ' + styles.mobileOnly}>Browse episodes <ArrowDown aria-hidden="true" size={16} /></a>
                                <Link href="/contact" className={styles.primary + ' ' + styles.desktopOnly}>Suggest a topic <ArrowUpRight aria-hidden="true" size={16} /></Link>
                            </> : <Link href="/contact" className={styles.primary}>Suggest a topic <ArrowUpRight aria-hidden="true" size={16} /></Link>}
                        </div>
                    </div>
                    {settings.cover ? <Image src={settings.cover} alt="" width={448} height={448} unoptimized priority className={styles.coverImage} /> : <NightArtwork />}
                    <section className={styles.distribution} aria-labelledby="podcast-platforms">
                        <h2 id="podcast-platforms" className={styles.kicker}>Where to listen</h2>
                        {(platforms.length > 0 || hasPlayableEpisodes) && <nav aria-labelledby="podcast-platforms" className={styles.platforms}>
                            {hasPlayableEpisodes && <a href="#episodes">On NecrotixLab</a>}
                            {platforms.map(([label, url]) => <a key={label} href={url} target="_blank" rel="noopener noreferrer">
                                {label}<ArrowUpRight aria-hidden="true" size={13} />
                            </a>)}
                        </nav>}
                        {platforms.length === 0 && <p>{latest
                            ? (hasPlayableEpisodes ? 'External links will appear when available.' : 'Open an episode to see its listening options.')
                            : 'Platform links will appear here when available.'}</p>}
                    </section>
                </header>

                <div className={styles.catalog}>
                {latest ? <section id="featured" aria-labelledby="featured-title" className={styles.featured + " scroll-mt-24"}>
                    <div className="grid items-start gap-4 sm:grid-cols-[112px_minmax(0,1fr)] sm:gap-7">
                        {featuredCover ? <Image src={featuredCover} alt="" width={224} height={224} unoptimized className="aspect-square w-20 rounded-xl object-cover sm:w-28" /> :
                            <div aria-hidden="true" className={styles.coverFallback + " aspect-square w-20 rounded-xl sm:w-28"} />}
                        <div className="min-w-0 space-y-4">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">{latest.featured ? 'Featured episode' : 'Latest episode'}</p>
                                <h2 id="featured-title" className="mt-2 break-words text-2xl font-semibold tracking-tight sm:text-4xl">{latest.title}</h2>
                                <EpisodeMeta {...latest} />
                            </div>
                            {latest.description && <p className="line-clamp-3 max-w-2xl whitespace-pre-line break-words leading-relaxed text-muted-foreground">{latest.description}</p>}
                            {(latest.audio || latest.youtube || latest.spotify) && <PodcastPlayer {...latest} cover={featuredCover} series={settings.title} persistent={podcastPublic} playButtonClassName={styles.episodePlay} />}
                            <Link href={'/podcast/' + latest.slug} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4">
                                Episode details <ArrowRight aria-hidden="true" className="h-4 w-4" />
                            </Link>
                        </div>
                    </div>
                </section> : <section aria-labelledby="coming-soon" className={styles.launchNote}>
                    <div className={styles.emptyHeading} aria-hidden="true">
                        <span className={styles.kicker}>Listen</span>
                        <span>Episodes</span>
                    </div>
                    <span aria-hidden="true" className={styles.coverFallback + ' ' + styles.previewCover} />
                    <div className={styles.previewContent}>
                        <p className={styles.kicker}>Player preview</p>
                        <h2 id="coming-soon">The first episode is coming soon</h2>
                        <p className={styles.previewIntro}>You can try the player now. There’s no audio to stream just yet.</p>
                        <PodcastLaunchPreview title={settings.title} cover={settings.cover} />
                    </div>
                </section>}

                {episodeCount > 0 && <section id="episodes" aria-labelledby="episodes-title" className={styles.library + " scroll-mt-24"}>
                    <div className={styles.libraryHeading + " flex flex-wrap items-baseline gap-x-3 gap-y-1"}>
                        <h2 id="episodes-title" className="text-3xl font-semibold tracking-tight">Episodes</h2>
                        <p className="text-sm text-muted-foreground">{filtered.length} {filtered.length === 1 ? 'episode' : 'episodes'}{filtered.length !== episodeCount && ' of ' + episodeCount}</p>
                    </div>
                    {episodeCount > 1 && <form className={styles.filters} action="/podcast#episodes" role="search" aria-label="Episodes">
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
                    {lead && <article aria-labelledby="lead-episode-title" className={styles.desktopLead}>
                        {featuredCover ? <Image src={featuredCover} alt="" width={320} height={320} unoptimized className={styles.leadCover} /> :
                            <span aria-hidden="true" className={styles.leadCover + ' ' + styles.coverFallback} />}
                        <div className={styles.leadCopy}>
                            <p className={styles.kicker}>{lead.featured ? 'Featured episode' : 'Latest episode'}</p>
                            <h3 id="lead-episode-title"><Link href={'/podcast/' + lead.slug}>{lead.title}</Link></h3>
                            <EpisodeMeta {...lead} />
                            {lead.description && <p className={styles.leadDescription}>{lead.description}</p>}
                            {podcastPublic && lead.audio && <PodcastEpisodePlayButton className={styles.episodePlay} track={{
                                slug: lead.slug, title: lead.title, audio: lead.audio, cover: featuredCover, series: settings.title,
                                description: lead.description.slice(0, 1300),
                            }} />}
                        </div>
                    </article>}
                    {filtered.length > 0 ? <ul role="list" className={styles.episodeList + (lead && filtered.length === 1 ? ' ' + styles.onlyLeadListed : '')}>
                        {filtered.map(e => {
                            const cover = e.cover || settings.cover;
                            const canPlay = podcastPublic && Boolean(e.audio);
                            return <li key={e.slug} className={styles.episodeRow + (e.slug === lead?.slug ? ' ' + styles.leadDuplicate : '')}>
                                <div className={styles.episodeText}>
                                    <Link href={'/podcast/' + e.slug} className={styles.episodeLink}>
                                        <div>
                                            <h3>{e.title}</h3>
                                            <div className={styles.rowMobileMeta}><EpisodeMeta {...e} /></div>
                                            {e.description && <p className={styles.episodeSummary}>{e.description}</p>}
                                        </div>
                                        {!canPlay && <ChevronRight className={styles.episodeArrow} aria-hidden="true" size={18} />}
                                    </Link>
                                    <span className={styles.rowCategory}>{e.category}</span>
                                    <span className={styles.rowDuration}>{e.duration}</span>
                                    {canPlay && <PodcastEpisodePlayButton className={styles.episodePlay} track={{ slug: e.slug, title: e.title, audio: e.audio, cover, series: settings.title, description: e.description.slice(0, 1300) }} />}
                                </div>
                                {cover ? <Image src={cover} alt="" width={144} height={144} unoptimized className={styles.episodeCover} /> :
                                    <span aria-hidden="true" className={styles.episodeCover + ' ' + styles.coverFallback} />}
                            </li>;
                        })}
                    </ul> : <div className="rounded-2xl border border-foreground/10 p-5 text-sm"><p>No episodes match these filters.</p>
                        <Link href="/podcast#episodes" className="mt-2 inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Clear filters</Link>
                    </div>}
                </section>}

                </div>
                </div>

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

                {latest && <section className={styles.prelaunch + ' ' + styles.mobileOnly} aria-labelledby="podcast-host">
                    <p className={styles.kicker}>Behind the microphone</p>
                    <div>
                        <h2 id="podcast-host">{settings.host || 'Get in touch'}</h2>
                        <Link href="/contact" className={styles.secondary}>Suggest a topic or get in touch <ArrowUpRight aria-hidden="true" size={16} /></Link>
                    </div>
                </section>}
            </div>
        </main>
    );
}
