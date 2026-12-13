import type { GalleryItemSetting } from './gallery-settings';

export const galleryPhotoPreviewPrefix = '/gallery-photo-preview/';
export const galleryPhotoPreviewWidth = 2560;
export const galleryPhotoPreviewMimeTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];

export function galleryPhotoIsOptedIn(item: GalleryItemSetting) {
    return item.type === 'image' && item.creativeType === 'photography'
        && item.indexPhotoPreview && item.isVisible && item.isIndexable && !item.isNsfw
        && Boolean(item.slug && item.mediaUrl);
}

export function galleryPhotoPreviewHref(slug: string) {
    return `${galleryPhotoPreviewPrefix}${encodeURIComponent(slug)}`;
}

export function indexableGalleryPhotoPath(item: GalleryItemSetting, allowedSourceUrls: ReadonlySet<string>) {
    return galleryPhotoIsOptedIn(item) && allowedSourceUrls.has(item.mediaUrl)
        ? galleryPhotoPreviewHref(item.slug)
        : undefined;
}
