import type { Prisma } from '@prisma/client';
import { getLocale } from 'next-intl/server';
import { prisma } from '@/lib/prisma';
import { normalizeHomepageContent } from '@/lib/homepage-content';
import { buildPublicIdentity } from '@/lib/public-identity';
import { cmsPostToPublicPost } from '@/lib/cms-posts';
import { cmsProjectToPortfolioProject } from '@/lib/cms-projects';
import { getManagedPageAccessSettings, isManagedPagePublic } from '@/lib/page-access';
import { normalizeGallerySettings } from '@/lib/gallery-settings';
import { protectGalleryMedia } from '@/lib/blog-media-protection';
import HomeClient from './HomeClient';

export const dynamic = 'force-dynamic';

const HOME_SECTION_LIMIT = 5;

export default async function HomePage() {
    const [settings, locale, availability] = await Promise.all([
        prisma.siteSettings.findUnique({ where: { id: 'default' } }).catch(() => null),
        getLocale(),
        getManagedPageAccessSettings(),
    ]);
    const homepage = normalizeHomepageContent(settings?.homepageContent);
    const publicIdentity = buildPublicIdentity(settings, homepage.profileImage);
    const identity = { ...publicIdentity, name: homepage.profileName || publicIdentity.name };
    const access = {
        blog: isManagedPagePublic(availability, 'blog'),
        gallery: isManagedPagePublic(availability, 'gallery'),
        projects: isManagedPagePublic(availability, 'projects'),
        wiki: isManagedPagePublic(availability, 'wiki'),
    };

    // An editorial feature is selected from published work, not from drafts or
    // a raw "latest created" list that pushes planned projects ahead of live work.
    const now = new Date();
    const publicPostQuery = {
        where: { status: 'PUBLISHED', OR: [{ publishedAt: null }, { publishedAt: { lte: now } }] },
        include: {
            postType: { select: { name: true, slug: true } },
            categoryRef: { select: { name: true, slug: true } },
        },
        orderBy: [{ publishedAt: { sort: 'desc', nulls: 'last' } }, { createdAt: 'desc' }],
    } satisfies Prisma.PostFindManyArgs;
    const showPosts = access.blog && homepage.showBlogPosts;
    const postLimit = Math.min(HOME_SECTION_LIMIT, homepage.homeBlogPostLimit);
    const [poetry, recentPosts, cmsProjects, galleryItems] = await Promise.all([
        showPosts ? prisma.post.findMany({
            ...publicPostQuery,
            where: { ...publicPostQuery.where, type: 'POETRY' },
            take: 1,
        }).catch(() => []) : [],
        showPosts ? prisma.post.findMany({ ...publicPostQuery, take: postLimit }).catch(() => []) : [],
        access.projects && homepage.showProjects ? prisma.project.findMany({
            where: { status: { in: ['COMPLETED', 'ONGOING'] }, OR: [{ publishedAt: null }, { publishedAt: { lte: now } }] },
            orderBy: [{ status: 'desc' }, { sortOrder: 'asc' }, { createdAt: 'desc' }],
            // Look past the display limit so a real image can lead the page
            // even when an earlier project has no artwork.
            take: 16,
        }).catch(() => []) : [],
        access.gallery && homepage.showGallery ? (async () => {
            const gallery = normalizeGallerySettings(settings?.galleryContent);
            const photos = gallery.items
                .filter(item => item.isVisible && !item.isNsfw && item.type === 'image' && item.creativeType === 'photography'
                    && Boolean(item.thumbnailUrl || item.mediaUrl) && Boolean(item.slug))
                .sort((a, b) => a.order - b.order);
            const homepageFrames = photos.slice(0, 4);
            const albums = showPosts ? photos.filter(photo => photo.story.trim()).slice(0, 2) : [];
            return (await protectGalleryMedia({ ...gallery, items: [...new Set([...homepageFrames, ...albums])] })).items;
        })().catch(() => []) : [],
    ]);

    const projects = cmsProjects.map(cmsProjectToPortfolioProject)
        .sort((a, b) => Number(b.status === 'completed') - Number(a.status === 'completed')
            || Number(Boolean(b.image || b.galleryImages?.length)) - Number(Boolean(a.image || a.galleryImages?.length)))
        .slice(0, Math.min(HOME_SECTION_LIMIT, homepage.homeProjectLimit));

    const posts = [...poetry, ...recentPosts.filter(post => post.id !== poetry[0]?.id)].slice(0, postLimit);

    return (
        <HomeClient
            content={homepage}
            identity={identity}
            locale={locale}
            access={access}
            posts={posts.map(post => cmsPostToPublicPost(post, locale))}
            projects={projects}
            galleryItems={galleryItems}
        />
    );
}
