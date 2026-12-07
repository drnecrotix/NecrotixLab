import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeHomepageAbout, readHomepageAbout } from '../../src/lib/home-about.ts';

test('visual signature is optional and retains a public media path', () => {
    assert.equal(normalizeHomepageAbout({}).signature, '');
    assert.equal(normalizeHomepageAbout({ signature: '/media/public-mark.png' }).signature, '/media/public-mark.png');
});

test('About form can save and clear the visual signature', () => {
    const form = new FormData();
    form.set('homepageAboutEdited', '1');
    form.set('aboutSignature', 'https://example.com/public-mark.webp');
    assert.equal(readHomepageAbout(form).signature, 'https://example.com/public-mark.webp');
    form.set('aboutSignature', '');
    assert.equal(readHomepageAbout(form).signature, '');
});
