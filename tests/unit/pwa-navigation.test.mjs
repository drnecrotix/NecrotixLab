import test from 'node:test';
import assert from 'node:assert/strict';
import { pwaContentLinks, visiblePwaTabs } from '../../src/lib/pwa-navigation.ts';
import { enabledPwaTabs, defaultPwaSettings } from '../../src/lib/pwa-settings.ts';

test('installed app does not surface restricted content sections in tabs or quick links', () => {
    const settings = { blog: 'PUBLIC', wiki: 'ADMIN_ONLY', podcast: 'DISABLED' };
    const customTabs = [
        ...enabledPwaTabs(defaultPwaSettings),
        { href: '/wiki/faq?ref=app', label: 'FAQ' },
        { href: '/podcast-guide', label: 'Guide' },
    ];
    assert.deepEqual(visiblePwaTabs(customTabs, settings).map((tab) => tab.href), ['/', '/blog', '/projects', '/podcast-guide']);
    assert.deepEqual(pwaContentLinks(settings).map((link) => link.href), ['/blog']);
});

test('public podcast joins installed app navigation when the administrator enables it', () => {
    const settings = { blog: 'PUBLIC', wiki: 'PUBLIC', podcast: 'PUBLIC' };
    assert.ok(visiblePwaTabs(enabledPwaTabs(defaultPwaSettings), settings).some((tab) => tab.href === '/podcast'));
    assert.deepEqual(pwaContentLinks(settings).map((link) => link.href), ['/blog', '/wiki', '/podcast']);
});
