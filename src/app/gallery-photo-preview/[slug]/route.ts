import { createHash } from 'node:crypto';
import { galleryPhotoPreviewWidth } from '@/lib/gallery-photo-indexing';
import { loadIndexableGalleryPhotos } from '@/lib/gallery-photo-indexing.server';
import { readMediaFile } from '@/lib/media-storage';
import { renderWatermarkedWebp } from '@/lib/watermarked-image';

export const dynamic = 'force-dynamic';

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    const search = await loadIndexableGalleryPhotos();
    const item = search?.items.find((entry) => entry.slug === slug);
    const asset = item && search?.assets.find((entry) => entry.url === item.mediaUrl);
    const unavailableHeaders = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' };
    if (!search || !asset) return new Response('Not found', { status: 404, headers: unavailableHeaders });

    const etag = '"' + createHash('sha256').update(JSON.stringify([
        'gallery-photo-v1', asset.key, asset.updatedAt, search.watermark, galleryPhotoPreviewWidth,
    ])).digest('hex') + '"';
    const cacheHeaders = { 'Cache-Control': 'public, no-cache, must-revalidate', ETag: etag };
    if (request.headers.get('if-none-match') === etag) return new Response(null, { status: 304, headers: cacheHeaders });

    try {
        const source = await readMediaFile(asset.key);
        const output = await renderWatermarkedWebp(source, galleryPhotoPreviewWidth, search.watermark);
        return new Response(new Uint8Array(output), {
            headers: { ...cacheHeaders, 'Content-Type': 'image/webp', 'Content-Disposition': 'inline', 'X-Content-Type-Options': 'nosniff' },
        });
    } catch {
        return new Response('Image temporarily unavailable', { status: 503, headers: { ...unavailableHeaders, 'Retry-After': '5' } });
    }
}
