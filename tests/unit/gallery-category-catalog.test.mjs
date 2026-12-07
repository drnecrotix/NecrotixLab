import assert from 'node:assert/strict';
import test from 'node:test';
import { galleryWorkCategory, normalizeGallerySettings } from '../../src/lib/gallery-settings.ts';

test('Gallery stores custom categories separately from hashtags and keeps artwork defaults', () => {
    const gallery = normalizeGallerySettings({ workCategories: ['Street', ' street ', '  Black   & white  '], items: [
        { mediaUrl: '/d.png', title: 'Digital', creativeType: 'digital-art' },
        { mediaUrl: '/p.png', title: 'Traditional', creativeType: 'painting' },
        { mediaUrl: '/s.png', title: 'Street', creativeType: 'photography', photoCategory: 'Street', tags: ['city'] },
        { mediaUrl: '/b.png', title: 'Print', creativeType: 'painting', workCategory: 'Black & white' },
    ] });
    assert.deepEqual(gallery.workCategories, ['Street', 'Black & white']);
    assert.deepEqual(gallery.items.map(galleryWorkCategory), ['Digital Art', 'Traditional Art', 'Street', 'Black & white']);
    assert.deepEqual(gallery.items[2].tags, ['city']);
});
