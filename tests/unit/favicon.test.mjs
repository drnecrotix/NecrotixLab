import assert from 'node:assert/strict';
import test from 'node:test';
import { browserFavicon, faviconSourceForSite, localFaviconSource, packPngFavicon, FAVICON_FRAME_SIZES } from '../../src/lib/favicon.ts';

test('same-site favicon metadata prioritizes a revisioned, compatible small icon', () => {
    const image = '/uploads/2026-09-21/1789984085384-nll2-.png';
    const origin = 'https://necrotixlab.com';
    assert.equal(faviconSourceForSite(origin + image, origin), image);
    const first = browserFavicon(origin + image, '167', origin);
    assert.equal(first.icon.length, 2);
    assert.match(first.icon[0].url, /^\/favicon\.ico\?v=\w+$/);
    assert.match(first.icon[1].url, /^\/browser-icon\.png\?v=\w+$/);
    assert.equal(first.icon[1].type, 'image/png');
    assert.notEqual(first.icon[1].url, browserFavicon(origin + image, '168', origin).icon[1].url);
    assert.equal(first.icon[0].type, 'image/x-icon');
    assert.match(first.icon[0].sizes, /48x48/);
    assert.notEqual(first.icon[0].url, browserFavicon(origin + image, '168', origin).icon[0].url);
});

test('favicon source rejects private, traversal and PWA endpoints', () => {
    assert.equal(localFaviconSource('/uploads/2026/a.png?v=2'), '/uploads/2026/a.png');
    assert.equal(localFaviconSource('/media/icons/brand.svg'), '/media/icons/brand.svg');
    for (const path of ['/pwa/icon/192.png', '/api/secret.png', '/uploads/%2e%2e/site.svg',
        '/uploads/a%5c..%5cx.svg', '//example.net/logo.png', 'https://example.net/logo.png', '/uploads/a.html']) {
        assert.equal(localFaviconSource(path), null, path);
    }
    assert.equal(browserFavicon('https://example.com/pwa/icon/192.png').icon.length, 2);
    assert.equal(browserFavicon('https://cdn.example.com/brand.svg').icon[2].url, 'https://cdn.example.com/brand.svg');
});

test('ICO directory advertises the supported frames and points to their PNG payloads', () => {
    const sample = Uint8Array.of(137, 80, 78, 71);
    const bytes = packPngFavicon(FAVICON_FRAME_SIZES.map(size => ({ size, png: sample })));
    const view = new DataView(bytes.buffer);
    assert.equal(view.getUint16(0, true), 0);
    assert.equal(view.getUint16(2, true), 1);
    assert.equal(view.getUint16(4, true), 3);
    FAVICON_FRAME_SIZES.forEach((size, index) => {
        const offset = 6 + index * 16;
        assert.equal(view.getUint8(offset), size);
        assert.equal(view.getUint8(offset + 1), size);
        const payload = view.getUint32(offset + 12, true);
        assert.deepEqual(bytes.slice(payload, payload + sample.length), sample);
    });
});
