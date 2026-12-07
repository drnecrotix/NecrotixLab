import test from 'node:test';
import assert from 'node:assert/strict';
import { selectRecentHomeEntries } from '../../src/lib/home-activity.ts';
import { homePartnerLogos, normalizeHomepageAbout } from '../../src/lib/home-about.ts';

test('new public entries without a publication timestamp sort by creation time', () => {
    const row = (id, createdAt, publishedAt = null) => ({ id, createdAt: new Date(createdAt), publishedAt });
    const old = row('old', '2022-01-01');
    const dated = row('dated', '2023-01-01', new Date('2025-01-01'));
    const fresh = row('fresh', '2026-01-01');
    assert.deepEqual(selectRecentHomeEntries([dated, old, fresh, dated], 2).map(item => item.id), ['fresh', 'dated']);
});

test('partners reuse explicitly saved public logos, not disabled, unsafe or demo logos', () => {
    const about = normalizeHomepageAbout({ partners: [
        { name: 'Client Inc', kind: 'client', logo: '/client.svg' },
        { name: 'Our partner', kind: 'partner', logo: '/override.svg' },
    ] });
    const settings = { partnerLogos: [
        { name: 'Our Partner', src: '/original.svg' },
        { name: 'Approved', src: '/approved.svg', href: 'https://example.com' },
        { name: 'Hidden', src: '/hidden.svg', enabled: false },
        { name: 'Preview', src: '/sample.svg' },
        { name: 'Broken', src: 'javascript:alert(1)' },
    ] };
    assert.deepEqual(homePartnerLogos(about, settings, ['/sample.svg']).map(p => [p.name, p.logo]), [
        ['Our partner', '/override.svg'], ['Approved', '/approved.svg'],
    ]);
    assert.deepEqual(homePartnerLogos(about, { ...settings, showMarquee: false }, []).map(p => p.name), ['Our partner']);
    assert.deepEqual(homePartnerLogos(about, undefined, []).map(p => p.name), ['Our partner']);
});
