import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeGoogleReviewLinks, readGoogleReviewLinks } from '../../src/lib/google-review-links.ts';

test('accepts native Google Business review and Maps profile links', () => {
    const profileUrl = 'https://www.google.com/maps/search/?api=1&query=Example&query_place_id=ChIJExample';
    const writeUrl = 'https://g.page/r/ExampleToken/review';
    assert.deepEqual(normalizeGoogleReviewLinks({ profileUrl, writeUrl }), { profileUrl, writeUrl });
    assert.equal(normalizeGoogleReviewLinks({ writeUrl: 'https://search.google.com/local/writereview?placeid=ChIJExample' }).writeUrl, 'https://search.google.com/local/writereview?placeid=ChIJExample');
});

test('rejects non-Google, login, insecure and redirect links', () => {
    for (const writeUrl of [
        'https://g.page.example.net/r/External/review',
        'https://accounts.google.com/signin',
        'http://g.page/r/Insecure/review',
        'https://name:secret@g.page/r/Embedded/review',
        'https://www.google.com/url?q=https%3A%2F%2Fexample.net',
        'https://g.page/r/Ex\tample/review',
    ]) assert.equal(normalizeGoogleReviewLinks({ writeUrl }).writeUrl, '');
});

test('admin can explicitly clear the banner, but missing fields preserve prior values', () => {
    const form = new FormData();
    assert.equal(readGoogleReviewLinks(form), undefined);
    form.set('googleReviewsProfileUrl', '');
    form.set('googleReviewsWriteUrl', '');
    assert.deepEqual(readGoogleReviewLinks(form), { profileUrl: '', writeUrl: '' });
    form.set('googleReviewsWriteUrl', 'https://example.net/review');
    assert.throws(() => readGoogleReviewLinks(form), /must be a Google Maps or Google Business Profile review link/);
});
