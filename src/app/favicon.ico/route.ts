import { readFile, stat } from 'node:fs/promises';
import { resolve } from 'node:path';
import sharp from 'sharp';
import { DEFAULT_FAVICON_ART, FAVICON_FRAME_SIZES, faviconSourceForSite, localFaviconSource, packPngFavicon } from '@/lib/favicon';
import { readMediaFile } from '@/lib/media-storage';
import { prisma } from '@/lib/prisma';
import { getPublicSiteUrl } from '@/lib/social-metadata';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const publicRoot = resolve(process.cwd(), 'public');
const maxSourceBytes = 10 * 1024 * 1024;
const headers = { 'Content-Type': 'image/x-icon', 'Cache-Control': 'public, max-age=0, must-revalidate', 'X-Content-Type-Options': 'nosniff' };

async function renderIcon(source: string) {
    const localPath = localFaviconSource(source);
    if (!localPath) return null;
    try {
        const isManagedRemote = localPath.startsWith('/media/');
        const absolute = resolve(publicRoot, localPath.slice(1));
        if (!isManagedRemote && (await stat(absolute)).size > maxSourceBytes) return null;
        const raw = isManagedRemote ? await readMediaFile(localPath.slice(1)) : await readFile(absolute);
        if (!raw.byteLength || raw.byteLength > maxSourceBytes) return null;
        const image = sharp(raw, { limitInputPixels: 24_000_000 }).rotate();
        const frames = await Promise.all(FAVICON_FRAME_SIZES.map(async (size) => ({
            size,
            png: await image.clone().resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer(),
        })));
        return packPngFavicon(frames);
    } catch { return null; }
}

let previous: { source: string; updatedAt: number; expires: number; ico: Uint8Array<ArrayBuffer> } | undefined;

export async function GET() {
    // Admin favicon only. App/manifest icons keep their own source and route.
    const settings = await prisma.siteSettings.findUnique({
        where: { id: 'default' }, select: { faviconUrl: true, updatedAt: true },
    }).catch(() => null);
    const source = faviconSourceForSite(settings?.faviconUrl || DEFAULT_FAVICON_ART, getPublicSiteUrl());
    const updatedAt = settings?.updatedAt?.getTime() ?? 0;
    if (previous?.source === source && previous.updatedAt === updatedAt && previous.expires > Date.now()) {
        return new Response(previous.ico, { headers });
    }
    const custom = await renderIcon(source);
    const ico = custom ?? await renderIcon(DEFAULT_FAVICON_ART);
    if (!ico) return new Response(null, { status: 404 });
    // Retry a temporarily unavailable custom image soon rather than caching the fallback.
    previous = custom ? { source, updatedAt, expires: Date.now() + 5 * 60_000, ico } : undefined;
    return new Response(ico, { headers });
}
