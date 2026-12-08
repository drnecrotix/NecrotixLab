import Link from 'next/link';
import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import { StatusToast } from '@/components/admin/StatusToast';
import { getManagedPageAccessSettings } from '@/lib/page-access';
import { normalizePodcastEpisode } from '@/lib/podcast-content';
import { loadPodcastEpisodes, loadPodcastSettings } from '@/lib/podcast-server';
import { importPodcastRss, savePodcastEpisode, savePodcastSettings } from './actions';

export const dynamic = 'force-dynamic';
const field = 'mt-1 w-full rounded-lg border border-foreground/10 bg-background px-3 py-2 text-sm text-foreground';
const panel = 'space-y-4 rounded-2xl border border-foreground/10 bg-foreground/[0.02] p-5';
const button = 'rounded-lg bg-foreground px-4 py-2 text-sm font-semibold text-background';
const link = 'rounded-lg border border-foreground/15 px-3 py-2 text-sm';

function Field({ name, label, value, required = false, multiline = false }: { name: string; label: string; value: string; required?: boolean; multiline?: boolean }) {
    return <label className="block text-sm font-medium">{label}{multiline
        ? <textarea name={name} defaultValue={value} rows={4} className={field} required={required} />
        : <input name={name} defaultValue={value} className={field} required={required} />}</label>;
}

export default async function PodcastAdmin({ searchParams }: { searchParams: Promise<{ edit?: string; saved?: string; imported?: string; error?: string }> }) {
    const session = await auth();
    if (!session?.user || !['OWNER', 'ADMIN', 'EDITOR'].includes(session.user.role)) redirect('/admin');
    const [settings, episodes, params, access] = await Promise.all([loadPodcastSettings(), loadPodcastEpisodes(false), searchParams, getManagedPageAccessSettings()]);
    const edit = episodes.find((episode) => episode.slug === params.edit);
    const episode = edit || normalizePodcastEpisode(null);
    const errors: Record<string, string> = { invalid: 'Invalid episode.', required: 'A title and an audio, Spotify or YouTube link are required.', rss: 'RSS import failed. Check the original Spotify/Anchor feed URL; redirects and oversized feeds are not accepted.' };
    const message = params.error ? errors[params.error] || 'Unable to save.' : params.saved ? 'Podcast saved.' : params.imported !== undefined ? 'New draft episodes: ' + params.imported : undefined;
    return <div className="mx-auto max-w-6xl space-y-6">
        <StatusToast type={params.error ? 'error' : message ? 'success' : undefined} message={message} />
        <header className="flex flex-wrap items-end justify-between gap-4">
            <div><p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Content</p><h1 className="mt-2 text-4xl font-semibold">Podcast</h1><p className="mt-2 text-sm text-muted-foreground">Manage your show, episodes and external distribution.</p></div>
            <div className="flex flex-wrap gap-2"><Link className={link} href="/podcast">Preview page</Link><Link className={link} href="/admin/navigation">Navigation</Link></div>
        </header>
        <div className="grid gap-3 sm:grid-cols-3">{[['Episodes', episodes.length], ['Published / scheduled', episodes.filter(e => e.published).length], ['Drafts', episodes.filter(e => !e.published).length]].map(([label, total]) => <div key={label} className={panel}><p className="text-xs text-muted-foreground">{label}</p><p className="text-2xl font-semibold">{total}</p></div>)}</div>
        <form action={savePodcastSettings} className={panel}>
            <h2 className="text-xl font-semibold">Show settings</h2>
            <p className="text-sm text-muted-foreground">Page availability: <strong>{access.podcast === 'PUBLIC' ? 'Public' : access.podcast === 'ADMIN_ONLY' ? 'Admin only' : 'Off'}</strong>. <Link href="/admin/settings" className="underline underline-offset-4">Manage in Settings → Page access</Link>.</p>
            <div className="grid gap-4 sm:grid-cols-2"><Field name="title" label="Show title" value={settings.title} required /><Field name="host" label="Host" value={settings.host} /><Field name="cover" label="Cover image URL or local path" value={settings.cover} /><Field name="spotify" label="Spotify show URL" value={settings.spotify} /><Field name="youtube" label="YouTube channel / podcast URL" value={settings.youtube} /><Field name="apple" label="Apple Podcasts URL" value={settings.apple} /></div>
            <Field name="description" label="Short description" value={settings.description} multiline />
            <Field name="about" label="About the show (optional, expanded on the public page)" value={settings.about} multiline />
            <Field name="rss" label="Spotify / Anchor RSS feed URL" value={settings.rss} />
            <p className="text-xs text-muted-foreground">Administrators can preview the page in Admin only mode before saving any settings or episodes. Public navigation is manual; add /podcast through Navigation when ready.</p>
            <fieldset className="space-y-4 rounded-xl border border-foreground/10 p-4">
                <legend className="px-2 text-sm font-semibold">Threads banner</legend>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="threadsBannerEnabled" defaultChecked={settings.threadsBannerEnabled} /> Show Threads banner</label>
                <Field name="threadsUrl" label="Threads profile URL (https://www.threads.com/@username)" value={settings.threadsUrl} />
                <Field name="threadsBannerTitle" label="Banner title" value={settings.threadsBannerTitle} />
                <Field name="threadsBannerDescription" label="Banner description" value={settings.threadsBannerDescription} multiline />
                <div className="grid gap-4 sm:grid-cols-2"><Field name="threadsBannerCta" label="Button label" value={settings.threadsBannerCta} /><Field name="threadsBannerImage" label="Optional artwork URL or local path" value={settings.threadsBannerImage} /></div>
                <p className="text-xs text-muted-foreground">The banner appears only when enabled and a valid Threads profile URL is saved. No external widget or tracking script is loaded.</p>
            </fieldset>
            <button className={button}>Save settings</button>
        </form>
        <form action={importPodcastRss} className={panel}><h2 className="text-xl font-semibold">RSS import</h2><p className="text-sm text-muted-foreground">Save the original feed URL first. Imports up to 100 recent feed entries as drafts. Repeated imports do not overwrite edited episodes.</p><button className={button}>Import from RSS</button></form>
        <section className={panel}><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-semibold">Episodes</h2><Link href="/admin/podcast#editor" className={link}>New episode</Link></div>
            {episodes.length === 0 && <p className="text-sm text-muted-foreground">No episodes yet.</p>}
            {episodes.map(e => <div key={e.slug} className="flex flex-wrap items-center justify-between gap-3 border-t border-foreground/10 py-3"><div className="min-w-0"><p className="break-words font-medium">{e.title}</p><p className="text-xs text-muted-foreground">{e.published ? 'Published / scheduled' : 'Draft'} · {e.category || 'Uncategorized'} · {e.date || 'Undated'}</p></div><Link href={'/admin/podcast?edit=' + e.slug + '#editor'} className={link}>Edit</Link></div>)}
        </section>
        <form key={edit?.slug || 'new'} id="editor" action={savePodcastEpisode} className={panel}>
            <h2 className="text-xl font-semibold">{edit ? 'Edit episode' : 'New episode'}</h2><input type="hidden" name="slug" value={edit?.slug || ''} />
            <Field name="title" label="Episode title" value={episode.title} required /><Field name="description" label="Show notes" value={episode.description} multiline />
            <div className="grid gap-4 sm:grid-cols-2"><Field name="category" label="Category" value={episode.category} /><label className="text-sm font-medium">Publication date<input type="date" name="date" className={field} defaultValue={episode.date} /></label><Field name="duration" label="Duration" value={episode.duration} /><Field name="cover" label="Cover image URL or local path" value={episode.cover} /><Field name="audio" label="HTTPS audio file URL" value={episode.audio} /><Field name="spotify" label="Spotify episode URL" value={episode.spotify} /><Field name="youtube" label="YouTube video URL or ID" value={episode.youtube} /></div>
            <Field name="transcript" label="Transcript (plain text)" value={episode.transcript} multiline />
            <div className="flex flex-wrap gap-4 text-sm"><label className="flex gap-2"><input type="checkbox" name="published" defaultChecked={episode.published} /> Published</label><label className="flex gap-2"><input type="checkbox" name="featured" defaultChecked={episode.featured} /> Featured</label></div>
            <div className="flex gap-2"><button className={button}>Save episode</button>{edit && <Link href="/admin/podcast#editor" className={link}>Cancel edit</Link>}</div>
        </form>
    </div>;
}
