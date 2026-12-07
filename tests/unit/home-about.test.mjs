import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeHomepageAbout, readHomepageAbout, safeAboutUrl } from '../../src/lib/home-about.ts';

test('legacy settings show About with no invented collaborations', () => {
    assert.deepEqual(normalizeHomepageAbout(undefined), { enabled: true, copyBg: '', copyEn: '', backgroundBg: '', backgroundEn: '', portrait: '', signature: '', partners: [] });
});

test('accepts named clients and partners, but removes duplicate and unsafe data', () => {
    const about = normalizeHomepageAbout({ enabled: false, copyEn: ' First line.\nSecond line. ',
        partners: [
            { name: ' Approved studio ', kind: 'partner', href: '/projects/studio', logo: '/uploads/logo.svg' },
            { name: 'approved studio', kind: 'partner', href: 'https://example.com' },
            { name: 'Approved client', kind: 'client', href: '//example.net/', logo: 'javascript:alert(1)' },
            { name: 'Unknown', kind: 'sponsor' },
        ],
    });
    assert.equal(about.enabled, false);
    assert.equal(about.copyEn, 'First line. Second line.');
    assert.deepEqual(about.partners, [
        { name: 'Approved studio', kind: 'partner', href: '/projects/studio', logo: '/uploads/logo.svg' },
        { name: 'Approved client', kind: 'client', href: '', logo: '' },
    ]);
    assert.equal(safeAboutUrl('https://person:token@example.org/logo.svg'), '');
    assert.equal(safeAboutUrl('/\\example.org/logo.svg'), '');
});

test('distinguishes untouched forms, clearing, and incomplete public entries', () => {
    const form = new FormData();
    assert.equal(readHomepageAbout(form), undefined);
    form.set('homepageAboutEdited', '1');
    assert.equal(readHomepageAbout(form).enabled, false);
    assert.deepEqual(readHomepageAbout(form).partners, []);
    form.set('aboutPartnerHref0', 'https://example.org/');
    assert.throws(() => readHomepageAbout(form), /Add a name/);
    form.set('aboutPartnerName0', 'Approved client');
    form.set('aboutPartnerKind0', 'client');
    assert.equal(readHomepageAbout(form).partners[0].href, 'https://example.org/');
    form.set('aboutPartnerLogo0', 'http://example.org/logo.svg');
    assert.throws(() => readHomepageAbout(form), /local path or a valid HTTPS URL/);
});

test('the homepage editor retains separate About and My Background copy and the portrait', () => {
    const form = new FormData();
    form.set('homepageAboutEdited', '1');
    form.set('aboutEnabled', 'on');
    form.set('aboutCopyEn', 'My studio');
    form.set('aboutBackgroundEn', 'My process');
    form.set('aboutBackgroundBg', 'Моят подход');
    form.set('aboutPortrait', '/media/profile.webp');
    const data = readHomepageAbout(form);
    assert.equal(data.copyEn, 'My studio');
    assert.equal(data.backgroundEn, 'My process');
    assert.equal(data.backgroundBg, 'Моят подход');
    assert.equal(data.portrait, '/media/profile.webp');
});
