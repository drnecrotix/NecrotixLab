import type { ManagedPageAccessSettings } from './page-access';
import type { PwaTabItem } from './pwa-settings';

const CONTENT_LINKS = [
    { href: '/blog', label: 'Journal', key: 'blog' },
    { href: '/wiki', label: 'Wiki', key: 'wiki' },
    { href: '/podcast', label: 'Podcast', key: 'podcast' },
] as const;

export type PwaContentLink = (typeof CONTENT_LINKS)[number];

export function pwaContentLinks(access: ManagedPageAccessSettings): PwaContentLink[] {
    return CONTENT_LINKS.filter((link) => access[link.key] === 'PUBLIC');
}

export function visiblePwaTabs(tabs: PwaTabItem[], access: ManagedPageAccessSettings) {
    return tabs.filter((tab) => {
        const path = tab.href.split(/[?#]/, 1)[0].replace(/\/+$/, '');
        const section = CONTENT_LINKS.find(({ href }) => path === href || path.startsWith(href + '/'));
        return !section || access[section.key] === 'PUBLIC';
    });
}
