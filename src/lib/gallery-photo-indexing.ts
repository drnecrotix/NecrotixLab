import type { GalleryItemSetting } from './gallery-settings';

export const galleryPhotoPreviewPrefix = '/gallery-photo-preview/';
export const galleryPhotoPreviewWidth = 2560;
export const galleryPhotoPreviewMimeTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];

export function galleryPhotoCanIndex(item: GalleryItemSetting, matchesOwner?: (name: string) => boolean) {
    if (item.type !== 'image' || item.creativeType !== 'photography' || !item.isVisible
        || !item.isIndexable || item.isNsfw || !item.slug || !item.mediaUrl || item.excludePhotoPreview) return false;

    // Preserve the owner's existing per-work permission. Automatic inclusion
    // needs a matching explicit byline, not a site's fallback title or a model credit.
    if (item.indexPhotoPreview) return true;
    const credit = item.photographer || item.artist;
    const rights = item.copyrightHolder.replace(/^©\s*/, '');
    return Boolean(matchesOwner?.(credit) && (!rights || matchesOwner(rights)));
}

export function galleryPhotoPreviewHref(slug: string) {
    return `${galleryPhotoPreviewPrefix}${encodeURIComponent(slug)}`;
}

export function indexableGalleryPhotoPath(item: GalleryItemSetting, allowedSourceUrls: ReadonlySet<string>, matchesOwner?: (name: string) => boolean) {
    return galleryPhotoCanIndex(item, matchesOwner) && allowedSourceUrls.has(item.mediaUrl)
        ? galleryPhotoPreviewHref(item.slug)
        : undefined;
}
