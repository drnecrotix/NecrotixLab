import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeProfileSocialLinks, readProfileSocialLinks } from '../../src/lib/profile-social-links.ts';

test('normalizes previously saved More Info links and skips invalid or duplicate URLs', () => {
    assert.deepEqual(normalizeProfileSocialLinks(undefined), []);
    assert.deepEqual(normalizeProfileSocialLinks([
        { label: ' Threads ', url: 'https://www.threads.com/@profile/' },
        { label: 'Duplicate', url: 'https://www.threads.com/@profile' },
        { label: 'Unsafe', url: 'javascript:alert(1)' },
        { label: 'Credentials', url: 'https://user:pass@example.com/' },
    ]), [{ label: 'Threads', url: 'https://www.threads.com/@profile/' }]);
});

test('distinguishes removing every link from saving a form without the editor', () => {
    const form = new FormData();
    assert.equal(readProfileSocialLinks(form), undefined);
    form.set('profileSocialLinksEdited', '1');
    assert.deepEqual(readProfileSocialLinks(form), []);
    form.append('profileSocialLabel', 'Bluesky');
    form.append('profileSocialUrl', 'https://bsky.app/profile/example.net');
    form.append('profileSocialLabel', '');
    form.append('profileSocialUrl', '');
    assert.deepEqual(readProfileSocialLinks(form), [{ label: 'Bluesky', url: 'https://bsky.app/profile/example.net' }]);
    form.set('profileSocialUrl', 'http://example.net');
    assert.throws(() => readProfileSocialLinks(form), /Invalid profile social links/);
});

test('validates each HTTPS profile and the maximum row count server-side', () => {
    const form = new FormData();
    form.set('profileSocialLinksEdited', '1');
    form.append('profileSocialLabel', 'Custom');
    form.append('profileSocialUrl', 'http://insecure.example');
    assert.throws(() => readProfileSocialLinks(form), /valid HTTPS/);
    form.set('profileSocialUrl', 'https://example.net/profile');
    for (let i = 0; i < 6; i++) {
        form.append('profileSocialLabel', 'More');
        form.append('profileSocialUrl', 'https://example.net/' + i);
    }
    assert.throws(() => readProfileSocialLinks(form), /Invalid profile social links/);
});
