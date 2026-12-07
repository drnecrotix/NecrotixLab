import assert from 'node:assert/strict';
import test from 'node:test';
import { galleryImageUrl, homepageGallerySrcSet } from '../../src/lib/gallery-image.ts';

test('homepage photo candidates preserve protection and cap requested width', () => {
    const src = '/api/protected-media/photo?scope=gallery';
    assert.equal(galleryImageUrl(src, 640), src + '&w=640');
    assert.deepEqual(homepageGallerySrcSet(src).split(', '), [320, 640, 960, 1280].map(width => src + '&w=' + width + ' ' + width + 'w'));
    assert.equal(homepageGallerySrcSet('https://example.com/image.jpg'), undefined);
    assert.equal(homepageGallerySrcSet('/gallery/fixture.svg'), undefined);
});
