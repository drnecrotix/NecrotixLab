import type { Prisma } from '@prisma/client';
import { getLocale } from 'next-intl/server';
import { prisma } from '@/lib/prisma';
import { normalizeHomepageContent } from '@/lib/homepage-content';
import { buildPublicIdentity } from '@/lib/public-identity';
import { cmsPostToPublicPost } from '@/lib/cms-posts';
import { cmsProjectToPortfolioProject } from '@/lib/cms-projects';
import { getManagedPageAccessSettings, isManagedPagePublic } from '@/lib/page-access';
import { normalizeGallerySettings } from '@/lib/gallery-settings';
import { visibleHomepageToolSlugs } from '@/lib/home-landing-data';
import { selectFeaturedProjects } from '@/lib/home-project-feature';
import { protectGalleryMedia } from '@/lib/blog-media-protection';
import { selectRecentHomeEntries } from '@/lib/home-activity';
import { homePartnerLogos } from '@/lib/home-about';
import { defaultExperienceContent } from '@/lib/experience-content';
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
    const showProjects = access.projects && homepage.showProjects;
    const projectVisibility: Prisma.ProjectWhereInput = { status: { in: ['COMPLETED', 'ONGOING'] }, OR: [{ publishedAt: null }, { publishedAt: { lte: now } }] };
    const showTools = homepage.showServicesAndLab;
    const aboutPosts = showPosts && homepage.about.enabled;
    const showAboutProjects = showProjects && homepage.about.enabled;
    const aboutProjectVisibility: Prisma.ProjectWhereInput = { status: { not: 'ARCHIVED' } };
    const aboutPostFields = { id: true, slug: true, title: true, publishedAt: true, createdAt: true } as const;
    const [poetry, recentPosts, cmsProjects, pinnedProject, galleryItems, toolsConfig, datedJourney, undatedJourney, journeyConfig, datedProjects, undatedProjects] = await Promise.all([
        showPosts ? prisma.post.findMany({
            ...publicPostQuery,
            where: { ...publicPostQuery.where, type: 'POETRY' },
            take: 1,
        }).catch(() => []) : [],
        showPosts ? prisma.post.findMany({ ...publicPostQuery, take: postLimit }).catch(() => []) : [],
        showProjects ? prisma.project.findMany({
            where: projectVisibility,
            orderBy: [{ publishedAt: { sort: 'desc', nulls: 'last' } }, { createdAt: 'desc' }],
            take: 18,
        }).catch(() => []) : [],
        showProjects && homepage.projectFeature.slug ? prisma.project.findFirst({
            where: { ...projectVisibility, slug: homepage.projectFeature.slug },
        }).catch(() => null) : null,
        access.gallery && homepage.showGallery ? (async () => {
            const gallery = normalizeGallerySettings(settings?.galleryContent);
            const photos = gallery.items
                .filter(item => item.isVisible && !item.isNsfw && item.type === 'image' && item.creativeType === 'photography'
                    && Boolean(item.thumbnailUrl || item.mediaUrl) && Boolean(item.slug))
                .sort((a, b) => a.order - b.order);
            return (await protectGalleryMedia({ ...gallery, items: photos.slice(0, 36) })).items;
        })().catch(() => []) : [],
        showTools ? prisma.page.findUnique({ where: { slug: '__service-tools-config' }, select: { content: true } }).catch(() => null) : null,
        aboutPosts ? prisma.post.findMany({
            where: { status: 'PUBLISHED', publishedAt: { lte: now } }, select: aboutPostFields,
            orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }], take: 5,
        }).catch(() => []) : [],
        aboutPosts ? prisma.post.findMany({
            where: { status: 'PUBLISHED', publishedAt: null }, select: aboutPostFields,
            orderBy: { createdAt: 'desc' }, take: 5,
        }).catch(() => []) : [],
        homepage.about.enabled && isManagedPagePublic(availability, 'journey')
            ? prisma.page.findUnique({ where: { slug: '__experience-config' }, select: { content: true } }).catch(() => null) : null,
        showAboutProjects ? prisma.project.findMany({
            where: { ...aboutProjectVisibility, publishedAt: { lte: now } }, select: aboutPostFields,
            orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }], take: 4,
        }).catch(() => []) : [],
        showAboutProjects ? prisma.project.findMany({
            where: { ...aboutProjectVisibility, publishedAt: null }, select: aboutPostFields,
            orderBy: { createdAt: 'desc' }, take: 4,
        }).catch(() => []) : [],
    ]);

    const candidates = [...cmsProjects];
    if (showProjects && !candidates.some(project => project.status === 'COMPLETED')) {
        const lastCompleted = await prisma.project.findFirst({
            where: { ...projectVisibility, status: 'COMPLETED' },
            orderBy: [{ publishedAt: { sort: 'desc', nulls: 'last' } }, { createdAt: 'desc' }],
        }).catch(() => null);
        if (lastCompleted) candidates.push(lastCompleted);
    }
    if (pinnedProject && !candidates.some(project => project.slug === pinnedProject.slug)) candidates.push(pinnedProject);
    candidates.sort((a, b) => (b.publishedAt ?? b.createdAt).getTime() - (a.publishedAt ?? a.createdAt).getTime());
    const projects = selectFeaturedProjects(candidates.map(cmsProjectToPortfolioProject), homepage.projectFeature.slug, homepage.homeProjectLimit);
    const posts = [...poetry.slice(0, 1), ...recentPosts.filter(post => post.id !== poetry[0]?.id)].slice(0, postLimit);

    const aboutJourney = selectRecentHomeEntries([...datedJourney, ...undatedJourney], 5).map(post => ({
        title: post.title, href: '/blog/' + encodeURIComponent(post.slug), date: (post.publishedAt ?? post.createdAt).toISOString(),
    }));
    const aboutProjects = selectRecentHomeEntries([...datedProjects, ...undatedProjects], 4).map(project => ({
        title: project.title, href: '/projects/' + encodeURIComponent(project.slug),
        date: (project.publishedAt ?? project.createdAt).toISOString(),
    }));
    const partners = homePartnerLogos(homepage.about, journeyConfig?.content, defaultExperienceContent.partnerLogos.map(logo => logo.src));

    return (
        <HomeClient
            content={{ ...homepage, about: { ...homepage.about, partners } }}
            identity={identity}
            locale={locale}
            access={access}
            posts={posts.map(post => cmsPostToPublicPost(post, locale))}
            aboutJourney={aboutJourney}
            aboutProjects={aboutProjects}
            projects={projects}
            galleryItems={galleryItems}
            enabledToolSlugs={visibleHomepageToolSlugs(toolsConfig?.content)}
        />
    );
}
