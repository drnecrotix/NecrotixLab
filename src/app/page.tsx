import { getPublicCreator } from '@/lib/creator-profile';
import { serializeStructuredData } from '@/lib/creator-structured-data';
import { getPublicSiteUrl } from '@/lib/social-metadata';
import { getLocale } from 'next-intl/server';
import { prisma } from '@/lib/prisma';
import { normalizeHomepageContent } from '@/lib/homepage-content';
import { buildPublicIdentity } from '@/lib/public-identity';
import { getManagedPageAccessSettings, isManagedPagePublic } from '@/lib/page-access';
import { compareHomePhotoRecency, normalizeGallerySettings } from '@/lib/gallery-settings';
import { protectGalleryMedia } from '@/lib/blog-media-protection';
import { selectRecentHomeEntries } from '@/lib/home-activity';
import { homePartnerLogos } from '@/lib/home-about';
import { defaultExperienceContent } from '@/lib/experience-content';
import HomeClient from './HomeClient';

export const dynamic = 'force-dynamic';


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

    const now = new Date();
    const aboutPosts = access.blog && homepage.showBlogPosts && homepage.about.enabled;
    const showAboutProjects = access.projects && homepage.showProjects && homepage.about.enabled;
    const aboutPostFields = { id: true, slug: true, title: true, publishedAt: true, createdAt: true } as const;
    const aboutJourneyFields = { ...aboutPostFields, category: true, categoryRef: { select: { name: true } } } as const;
    const [galleryItems, datedJourney, undatedJourney, journeyConfig, datedProjects, undatedProjects] = await Promise.all([
        access.gallery && homepage.showGallery ? (async () => {
            const gallery = normalizeGallerySettings(settings?.galleryContent);
            const photos = gallery.items
                .filter(item => item.isVisible && !item.isNsfw && item.type === 'image' && item.creativeType === 'photography'
                    && Boolean(item.thumbnailUrl || item.mediaUrl) && Boolean(item.slug))
                .sort(compareHomePhotoRecency);
            return (await protectGalleryMedia({ ...gallery, items: photos.slice(0, 36) })).items;
        })().catch(() => []) : [],
        aboutPosts ? prisma.post.findMany({
            where: { status: 'PUBLISHED', publishedAt: { lte: now } }, select: aboutJourneyFields,
            orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }], take: 5,
        }).catch(() => []) : [],
        aboutPosts ? prisma.post.findMany({
            where: { status: 'PUBLISHED', publishedAt: null }, select: aboutJourneyFields,
            orderBy: { createdAt: 'desc' }, take: 5,
        }).catch(() => []) : [],
        homepage.about.enabled && isManagedPagePublic(availability, 'journey')
            ? prisma.page.findUnique({ where: { slug: '__experience-config' }, select: { content: true } }).catch(() => null) : null,
        showAboutProjects ? prisma.project.findMany({
            where: { status: { not: 'ARCHIVED' }, publishedAt: { lte: now } }, select: aboutPostFields,
            orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }], take: 4,
        }).catch(() => []) : [],
        showAboutProjects ? prisma.project.findMany({
            where: { status: { not: 'ARCHIVED' }, publishedAt: null }, select: aboutPostFields,
            orderBy: { createdAt: 'desc' }, take: 4,
        }).catch(() => []) : [],
    ]);

    const aboutJourney = selectRecentHomeEntries([...datedJourney, ...undatedJourney], 5).map(post => ({
        title: post.title, href: '/blog/' + encodeURIComponent(post.slug), date: (post.publishedAt ?? post.createdAt).toISOString(),
        category: post.categoryRef?.name.trim() || post.category?.trim() || '',
    }));
    const aboutProjects = selectRecentHomeEntries([...datedProjects, ...undatedProjects], 4).map(project => ({
        title: project.title, href: '/projects/' + encodeURIComponent(project.slug),
        date: (project.publishedAt ?? project.createdAt).toISOString(),
    }));
    const partners = homePartnerLogos(homepage.about, journeyConfig?.content, defaultExperienceContent.partnerLogos.map(logo => logo.src));

    const creator = access.wiki ? await getPublicCreator() : null;
    const homeUrl = new URL('/', getPublicSiteUrl()).href;
    const websiteSchema = {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        '@id': `${homeUrl}#website`,
        url: homeUrl,
        name: 'Necrotix Lab',
        creator: creator ?? undefined,
    };
    return (
        <>
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeStructuredData(websiteSchema) }} />
            <HomeClient
                content={{ ...homepage, about: { ...homepage.about, partners } }}
                identity={identity}
                locale={locale}
                access={access}
                aboutJourney={aboutJourney}
                aboutProjects={aboutProjects}
                galleryItems={galleryItems}
            />
        </>
    );
}
