import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { normalizeGallerySettings } from '../../src/lib/gallery-settings.ts';
import { isCreatorByline } from '../../src/lib/creator-structured-data.ts';
import { defaultContentWatermarkSettings } from '../../src/lib/content-watermark.ts';
import { galleryPhotoPreviewWidth, indexableGalleryPhotoPath } from '../../src/lib/gallery-photo-indexing.ts';
import { renderWatermarkedWebp } from '../../src/lib/watermarked-image.ts';

const sourceUrl = '/uploads/photos/owned.jpg';
const managed = new Set([sourceUrl]);
function photo(options = {}) {
    return normalizeGallerySettings({ items: [{ slug: 'test-photo', mediaUrl: sourceUrl, creativeType: 'photography', ...options }] }).items[0];
}

test('manual photo approvals remain supported without an author match', () => {
    assert.equal(indexableGalleryPhotoPath(photo(), managed), undefined);
    assert.equal(indexableGalleryPhotoPath(photo({ indexPhotoPreview: 'true' }), managed), undefined);
    assert.equal(indexableGalleryPhotoPath(photo({ indexPhotoPreview: true }), managed), '/gallery-photo-preview/test-photo');
});

test('hidden, sensitive, non-indexable, non-photo and unmanaged works cannot publish previews', () => {
    const optedIn = { indexPhotoPreview: true };
    for (const change of [{ isVisible: false }, { isNsfw: true }, { isIndexable: false }, { creativeType: 'digital-art' }, { mediaUrl: 'https://other.invalid/private.jpg' }]) {
        assert.equal(indexableGalleryPhotoPath(photo({ ...optedIn, ...change }), managed), undefined);
    }
    assert.equal(indexableGalleryPhotoPath(photo(optedIn), new Set()), undefined);
});

test('public owner photographs qualify by explicit byline without a manual switch', () => {
    const matchesOwner = (credit) => isCreatorByline(credit, { name: 'Nikola Stoyanov', alternateName: ['Dr Necrotix', 'Никола Стоянов'] });
    const path = (fields) => indexableGalleryPhotoPath(photo(fields), managed, matchesOwner);
    assert.equal(path({ photographer: 'Dr. Necrotix' }), '/gallery-photo-preview/test-photo');
    assert.equal(path({ artist: 'Никола Стоянов', copyrightHolder: '© Nikola Stoyanov' }), '/gallery-photo-preview/test-photo');
    for (const fields of [
        {}, { model: 'Nikola Stoyanov' }, { photographer: 'Guest', artist: 'Nikola Stoyanov' },
        { photographer: 'Nikola Stoyanov and Guest' }, { photographer: 'Nikola Stoyanov', copyrightHolder: 'Guest' },
        { photographer: 'Nikola Stoyanov', excludePhotoPreview: true },
        { indexPhotoPreview: true, excludePhotoPreview: true }, { photographer: 'Nikola Stoyanov', isNsfw: true },
    ]) assert.equal(path(fields), undefined);
});

test('preview is a re-encoded WebP with the current watermark in the pixels and no EXIF', async () => {
    const source = await sharp({ create: { width: 900, height: 600, channels: 3, background: '#727272' } })
        .withExif({ IFD0: { Artist: 'Original metadata' } }).jpeg().toBuffer();
    const [preview, unmarked] = await Promise.all([
        renderWatermarkedWebp(source, galleryPhotoPreviewWidth, defaultContentWatermarkSettings),
        renderWatermarkedWebp(source, galleryPhotoPreviewWidth, { ...defaultContentWatermarkSettings, enabled: false }),
    ]);
    const metadata = await sharp(preview).metadata();
    assert.equal(metadata.format, 'webp');
    assert.equal(metadata.width, 900);
    assert.equal(metadata.height, 600);
    assert.equal(metadata.exif, undefined);
    const crop = { left: 620, top: 530, width: 280, height: 70 };
    const [markedPixels, unmarkedPixels] = await Promise.all([
        sharp(preview).extract(crop).raw().toBuffer(),
        sharp(unmarked).extract(crop).raw().toBuffer(),
    ]);
    assert.ok(markedPixels.some((pixel, index) => Math.abs(pixel - unmarkedPixels[index]) > 8), 'the overlay changes actual pixels');
});
