import 'server-only';

import { cache } from 'react';
import { CONTENT_WATERMARK_CONFIG_SLUG, normalizeContentWatermarkSettings } from '@/lib/content-watermark';
import { isCreatorByline } from '@/lib/creator-structured-data';
import { getPublicCreator } from '@/lib/creator-profile';
import { galleryPhotoCanIndex, galleryPhotoPreviewMimeTypes, indexableGalleryPhotoPath } from '@/lib/gallery-photo-indexing';
import { PAGE_ACCESS_CONFIG_SLUG, isManagedPagePublic, normalizeManagedPageAccessSettings } from '@/lib/page-access';
import { prisma } from '@/lib/prisma';
import { normalizeGallerySettings } from '@/lib/gallery-settings';
import { normalizeSeoDefaults } from '@/lib/seo-settings';
import { resolveSiteMode } from '@/lib/site-mode';

export const loadIndexableGalleryPhotos = cache(async () => {
    try {
        const [site, access, siteMode, watermarkPage] = await Promise.all([
            prisma.siteSettings.findUnique({ where: { id: 'default' }, select: { galleryContent: true, seoDefaults: true } }),
            prisma.page.findUnique({ where: { slug: PAGE_ACCESS_CONFIG_SLUG }, select: { content: true } }),
            prisma.siteModeSettings.findUnique({ where: { id: 'default' } }),
            prisma.page.findUnique({ where: { slug: CONTENT_WATERMARK_CONFIG_SLUG }, select: { content: true } }),
        ]);
        if (!site || !normalizeSeoDefaults(site.seoDefaults).indexSite
            || !isManagedPagePublic(normalizeManagedPageAccessSettings(access?.content), 'gallery')
            || (siteMode && resolveSiteMode(siteMode).mode !== 'NORMAL')) return null;
        const watermark = normalizeContentWatermarkSettings(watermarkPage?.content);
        if (!watermark.enabled || watermark.renderMode !== 'pixel') return null;
        const creator = await getPublicCreator();
        const matchesOwner = (credit: string) => isCreatorByline(credit, creator);
        const items = normalizeGallerySettings(site.galleryContent).items.filter((item) => galleryPhotoCanIndex(item, matchesOwner));
        if (!items.length) return null;
        const assets = await prisma.mediaAsset.findMany({
            where: { url: { in: [...new Set(items.map((item) => item.mediaUrl))] }, mimeType: { in: galleryPhotoPreviewMimeTypes } },
            select: { url: true, key: true, updatedAt: true },
        });
        return { assets, items, watermark, matchesOwner };
    } catch {
        return null;
    }
});


export const galleryPhotoSearchPaths = cache(async () => {
    const search = await loadIndexableGalleryPhotos();
    if (!search) return new Map<string, string>();
    const allowed = new Set(search.assets.map((asset) => asset.url));
    return new Map(search.items.flatMap((item) => {
        const path = indexableGalleryPhotoPath(item, allowed, search.matchesOwner);
        return path ? [[item.slug, path] as const] : [];
    }));
});
