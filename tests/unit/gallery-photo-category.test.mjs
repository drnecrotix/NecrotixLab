import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeGallerySettings } from '../../src/lib/gallery-settings.ts';

test('photo categories persist separately from tags and do not inherit them', () => {
    const item = { mediaUrl: '/photo.jpg', creativeType: 'photography', type: 'image' };
    const gallery = normalizeGallerySettings({ items: [
        { ...item, title: 'Portrait', photoCategory: '  Studio   Portraits  ', tags: ['#portrait', 'natural light'] },
        { ...item, title: 'Uncategorized', tags: ['landscape'] },
        { ...item, title: 'Artwork', creativeType: 'digital-art', photoCategory: 'Not a photograph' },
    ] });
    assert.equal(gallery.items[0].photoCategory, 'Studio Portraits');
    assert.deepEqual(gallery.items[0].tags, ['portrait', 'natural light']);
    assert.equal(gallery.items[1].photoCategory, '');
    assert.equal(gallery.items[2].photoCategory, '');
    assert.equal(normalizeGallerySettings(JSON.parse(JSON.stringify(gallery))).items[0].photoCategory, 'Studio Portraits');
});
