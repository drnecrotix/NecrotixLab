'use server';

import { createHash, randomUUID } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { normalizePodcastSettings, podcastRevolutUrl, parsePodcastPlatformsField, PODCAST_LANDING_COPY, normalizePodcastEpisode, PODCAST_CONFIG_SLUG, PODCAST_EPISODE_PREFIX, podcastEpisodeSlug } from '@/lib/podcast-content';
import { fetchPodcastRss } from '@/lib/podcast-rss';
import { loadPodcastSettings } from '@/lib/podcast-server';

async function requireEditor() {
    const session = await auth();
    if (!session?.user || !['OWNER', 'ADMIN', 'EDITOR'].includes(session.user.role)) redirect('/admin');
}

function refresh() {
    revalidatePath('/podcast', 'layout');
    revalidatePath('/admin/podcast');
    revalidatePath('/sitemap.xml');
}

export async function savePodcastSettings(form: FormData) {
    await requireEditor();
    const current = await loadPodcastSettings();
    const submitted = Object.fromEntries(form.entries());
    const platforms = parsePodcastPlatformsField(form.get('platforms'));
    if (form.has('platforms') && platforms === null) redirect('/admin/podcast?error=platforms');
    const donateUrl = form.get('landing.donateUrl');
    if (typeof donateUrl === 'string' && donateUrl.trim() && !podcastRevolutUrl(donateUrl)) redirect('/admin/podcast?error=revolut');
    const landingKeys = [...Object.keys(PODCAST_LANDING_COPY), 'photo', 'photoAlt', 'photoCredit', 'contactUrl', 'topics', 'donateUrl'];
    const landing = {
        ...current.landing,
        ...Object.fromEntries(landingKeys.filter(key => form.has('landing.' + key)).map(key => [key, form.get('landing.' + key)])),
        showEpisodes: form.has('layout') ? form.has('landing.showEpisodes') : current.landing.showEpisodes,
    };
    const content = normalizePodcastSettings({
        ...current, ...submitted, landing, platforms: platforms ?? current.platforms, enabled: current.enabled,
        threadsBannerEnabled: form.get('threadsBannerEnabled') === 'on',
    });
    await prisma.page.upsert({ where: { slug: PODCAST_CONFIG_SLUG },
        create: { slug: PODCAST_CONFIG_SLUG, title: 'Podcast configuration', status: 'DRAFT', content },
        update: { status: 'DRAFT', content } });
    refresh();
    redirect('/admin/podcast?saved=1');
}

export async function savePodcastEpisode(form: FormData) {
    await requireEditor();
    const requested = String(form.get('slug') || '');
    const existing = requested ? podcastEpisodeSlug(requested) : '';
    if (requested && !existing) redirect('/admin/podcast?error=invalid');
    const slug = existing || 'ep-' + randomUUID();
    const key = PODCAST_EPISODE_PREFIX + slug;
    const row = existing ? await prisma.page.findUnique({ where: { slug: key } }) : null;
    if (existing && !row) redirect('/admin/podcast?error=invalid');
    const content = normalizePodcastEpisode({ ...Object.fromEntries(form.entries()),
        published: form.get('published') === 'on', featured: form.get('featured') === 'on',
        sourceGuid: normalizePodcastEpisode(row?.content).sourceGuid });
    if (!content.title || (!content.externalUrl && !content.audio && !content.spotify && !content.youtube)) redirect('/admin/podcast?error=required' + (existing ? '&edit=' + existing : ''));
    await prisma.page.upsert({ where: { slug: key },
        create: { slug: key, title: content.title, status: 'DRAFT', content },
        update: { title: content.title, status: 'DRAFT', content } });
    refresh();
    redirect('/admin/podcast?saved=1');
}

export async function importPodcastRss() {
    await requireEditor();
    let count = 0;
    try {
        const settings = await loadPodcastSettings();
        const items = await fetchPodcastRss(settings.rss);
        for (const item of items) {
            const slug = PODCAST_EPISODE_PREFIX + 'rss-' + createHash('sha256').update(item.sourceGuid).digest('hex').slice(0, 32);
            const content = normalizePodcastEpisode(item);
            const existing = await prisma.page.findUnique({ where: { slug }, select: { id: true } });
            if (existing) continue;
            await prisma.page.upsert({ where: { slug }, update: {}, create: { slug, title: content.title, status: 'DRAFT', content } });
            count += 1;
        }
    } catch {
        refresh();
        redirect('/admin/podcast?error=rss');
    }
    refresh();
    redirect('/admin/podcast?imported=' + count);
}
