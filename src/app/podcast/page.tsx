import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { getManagedPageAccessSettings, isManagedPagePublic, requireManagedPageAccess } from '@/lib/page-access';
import { FeatureInDevelopment } from '@/components/layout/FeatureInDevelopment';
import { loadPodcastSettings, loadPodcastEpisodes } from '@/lib/podcast-server';
import { getPublicSiteUrl } from '@/lib/social-metadata';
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
    if (!await requireManagedPageAccess('podcast')) return <FeatureInDevelopment />;
    const [settings, episodes, params] = await Promise.all([loadPodcastSettings(), loadPodcastEpisodes(), searchParams]);
    const latest = episodes.find(e => e.featured) || episodes[0];
    const query = typeof params.q === 'string' ? params.q.slice(0, 200) : '';
    const category = typeof params.category === 'string' ? params.category.slice(0, 80) : '';
    const categories = [...new Set(episodes.map(e => e.category).filter(Boolean))].sort();
    const filtered = episodes.filter(e => (!category || e.category === category) && (!query || (e.title + ' ' + e.description + ' ' + e.category).toLowerCase().includes(query.toLowerCase())));
    const platforms = [['Spotify', settings.spotify], ['YouTube', settings.youtube], ['Apple Podcasts', settings.apple], ['RSS', settings.rss]];
    const schema = { '@context': 'https://schema.org', '@type': 'PodcastSeries', name: settings.title, description: settings.description, url: getPublicSiteUrl() + '/podcast', author: { '@type': 'Person', name: settings.host } };
    return <main className="min-h-screen bg-background px-5 pb-24 pt-28 text-foreground sm:px-8 md:pt-36">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
        <div className="mx-auto max-w-6xl space-y-14">
            <header className="grid items-center gap-8 border-b border-foreground/10 pb-10 md:grid-cols-[1fr_auto]">
                <div><p className="font-mono text-xs uppercase tracking-[0.3em] text-muted-foreground">Independent podcast · {settings.host}</p><h1 className="mt-5 break-words text-5xl font-semibold tracking-tight sm:text-7xl">{settings.title}</h1><p className="mt-5 max-w-2xl whitespace-pre-line text-lg leading-relaxed text-muted-foreground">{settings.description}</p><div className="mt-6 flex flex-wrap gap-2">{platforms.filter(([, url]) => url).map(([label, url]) => <a key={label} href={url} target="_blank" rel="noopener noreferrer" className="rounded-full border border-foreground/15 px-4 py-2 text-sm">{label}</a>)}</div></div>
                {settings.cover && <Image src={settings.cover} alt={settings.title} width={280} height={280} unoptimized className="aspect-square w-full max-w-[280px] rounded-2xl object-cover" />}
            </header>
            {latest ? <section className="space-y-4 rounded-2xl border border-foreground/10 bg-foreground/[0.02] p-5 sm:p-8"><p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">{latest.featured ? 'Featured episode' : 'Latest episode'}</p><Link href={'/podcast/' + latest.slug} className="block text-3xl font-semibold hover:underline">{latest.title}</Link><p className="text-sm text-muted-foreground">{[latest.category, latest.date, latest.duration].filter(Boolean).join(' · ')}</p><p className="whitespace-pre-line text-muted-foreground">{latest.description.slice(0, 500)}</p><PodcastPlayer {...latest} /></section> : <section className="rounded-2xl border border-foreground/10 p-8 text-muted-foreground">The first episode is coming soon.</section>}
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
            <section className="space-y-6"><h2 className="text-3xl font-semibold">Episodes</h2>
                <form className="flex flex-wrap gap-2" action="/podcast"><input name="q" aria-label="Search episodes" placeholder="Search episodes" defaultValue={query} className="min-w-0 flex-1 rounded-xl border border-foreground/10 bg-background px-4 py-2" /><select name="category" aria-label="Category" defaultValue={category} className="max-w-full rounded-xl border border-foreground/10 bg-background px-4 py-2"><option value="">All categories</option>{categories.map(c => <option key={c}>{c}</option>)}</select><button className="rounded-xl bg-foreground px-4 py-2 text-background">Filter</button></form>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{filtered.map(e => <Link key={e.slug} href={'/podcast/' + e.slug} className="overflow-hidden rounded-2xl border border-foreground/10 transition hover:border-foreground/35">{(e.cover || settings.cover) && <Image src={e.cover || settings.cover} alt="" width={400} height={225} unoptimized className="aspect-video w-full object-cover" />}<div className="space-y-2 p-5"><p className="text-xs uppercase tracking-wider text-muted-foreground">{[e.category, e.date, e.duration].filter(Boolean).join(' · ')}</p><h3 className="break-words text-xl font-semibold">{e.title}</h3><p className="line-clamp-3 text-sm text-muted-foreground">{e.description}</p></div></Link>)}</div>
                {!filtered.length && <p className="text-sm text-muted-foreground">No episodes found.</p>}
            </section>
            <section className="border-t border-foreground/10 pt-8"><h2 className="text-2xl font-semibold">Behind the microphone</h2><p className="mt-2 text-muted-foreground">{settings.host} · <Link href="/contact" className="underline">Suggest a topic or get in touch</Link></p></section>
        </div>
    </main>;
}
