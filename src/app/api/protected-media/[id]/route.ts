import { NextResponse } from 'next/server';
import { createHash } from 'node:crypto';
import { renderWatermarkedWebp } from '@/lib/watermarked-image';
import { contentReferencesMedia } from '@/lib/blog-media-protection';
import { normalizeGallerySettings } from '@/lib/gallery-settings';
import { normalizeContentWatermarkSettings, CONTENT_WATERMARK_CONFIG_SLUG } from '@/lib/content-watermark';
import { readMediaFile } from '@/lib/media-storage';
import { prisma } from '@/lib/prisma';
import { galleryImageWidth } from '@/lib/gallery-image';
import { recordRuntimeError } from '@/lib/runtime-errors.server';

export const dynamic = 'force-dynamic';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const requestedWidth = Number(new URL(request.url).searchParams.get('w'));
    const targetWidth = galleryImageWidth(Number.isFinite(requestedWidth) && requestedWidth > 0 ? requestedWidth : 2560);
    const galleryOnly = new URL(request.url).searchParams.get('scope') === 'gallery';
    const [asset, posts, projects, siteSettings, watermarkPage] = await Promise.all([
        prisma.mediaAsset.findUnique({ where: { id }, select: { key: true, url: true, mimeType: true, updatedAt: true } }),
        galleryOnly ? Promise.resolve([]) : prisma.post.findMany({
            where: { status: 'PUBLISHED', OR: [{ publishedAt: null }, { publishedAt: { lte: new Date() } }] },
            select: { content: true },
        }),
        galleryOnly ? Promise.resolve([]) : prisma.project.findMany({
            where: { status: { not: 'ARCHIVED' } },
            select: { content: true },
        }),
        prisma.siteSettings.findUnique({ where: { id: 'default' }, select: { galleryContent: true, updatedAt: true } }),
        prisma.page.findUnique({ where: { slug: CONTENT_WATERMARK_CONFIG_SLUG }, select: { content: true, updatedAt: true } }),
    ]);

    const gallery = normalizeGallerySettings(siteSettings?.galleryContent);
    const galleryReferencesAsset = gallery.items.some((item) => item.isVisible && [
        item.type === 'image' ? item.mediaUrl : '',
        item.thumbnailUrl,
        item.socialImageUrl,
        ...item.additionalImages,
    ].includes(asset?.url ?? ''));
    const publicContentReferencesAsset = asset && (
        posts.some((post) => contentReferencesMedia(post.content, asset.url))
        || projects.some((project) => contentReferencesMedia(project.content, asset.url))
        || galleryReferencesAsset
    );

    if (!asset || !asset.mimeType.startsWith('image/') || !publicContentReferencesAsset) {
        return new NextResponse('Not Found', { status: 404, headers: { 'Cache-Control': 'no-store' } });
    }

    const etag = `"${createHash('sha256').update(`v2:${targetWidth}:${id}:${asset.updatedAt.toISOString()}:${siteSettings?.updatedAt.toISOString() || ''}:${watermarkPage?.updatedAt.toISOString() || ''}`).digest('hex').slice(0, 24)}"`;
    if (request.headers.get('if-none-match') === etag) return new NextResponse(null, { status: 304, headers: { ETag: etag, 'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800' } });

    try {
        const settings = normalizeContentWatermarkSettings(watermarkPage?.content);
        const source = await readMediaFile(asset.key);
        const output = await renderWatermarkedWebp(source, targetWidth, settings);

        return new NextResponse(new Uint8Array(output), {
            headers: {
                'Content-Type': 'image/webp',
                'Content-Disposition': 'inline',
                'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800',
                'ETag': etag,
                'X-Content-Type-Options': 'nosniff',
                'X-Robots-Tag': 'noindex, nofollow, noarchive, noimageindex',
                'Referrer-Policy': 'same-origin',
            },
        });
    } catch (error) {
        await recordRuntimeError({ source: 'media', kind: 'image', path: '/api/protected-media/[id]', status: 503, code: error instanceof Error ? error.name : 'MediaProcessingError' });
        return new NextResponse('Image temporarily unavailable', { status: 503, headers: { 'Cache-Control': 'no-store', 'Retry-After': '5' } });
    }
}
