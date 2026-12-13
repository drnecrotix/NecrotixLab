import 'server-only';

import { cache } from 'react';
import { creatorPerson } from '@/lib/creator-structured-data';
import { prisma } from '@/lib/prisma';
import { getManagedPageAccessSettings, isManagedPagePublic } from '@/lib/page-access';
import { buildPublicIdentity, type PublicIdentity } from '@/lib/public-identity';
import { normalizeHomepageContent } from '@/lib/homepage-content';
import { absoluteSocialMediaUrl, getPublicSiteUrl } from '@/lib/social-metadata';
import { wikiHtmlToText } from '@/lib/wiki-articles';
import { normalizePersonalWikiContent, PERSONAL_WIKI_CONFIG_SLUG, type PersonalWikiContent } from '@/lib/wiki-content';

export function personFromWiki(wiki: PersonalWikiContent, identity: PublicIdentity) {
    return creatorPerson({
        siteUrl: getPublicSiteUrl(),
        name: wiki.title,
        aliases: wiki.aliases,
        description: wikiHtmlToText(wiki.lead).slice(0, 300),
        image: absoluteSocialMediaUrl(wiki.portrait || identity.avatar),
        profiles: [identity.githubUrl, identity.linkedinUrl, identity.instagramUrl],
    });
}

export const getPublicCreator = cache(async () => {
    const access = await getManagedPageAccessSettings();
    if (!isManagedPagePublic(access, 'wiki')) return null;
    const [page, settings] = await Promise.all([
        prisma.page.findUnique({ where: { slug: PERSONAL_WIKI_CONFIG_SLUG }, select: { content: true } }),
        prisma.siteSettings.findUnique({ where: { id: 'default' } }),
    ]).catch(() => [undefined, undefined] as const);
    if (page === undefined) return null;
    const wiki = normalizePersonalWikiContent(page?.content);
    if (!wiki.enabled) return null;
    const homepage = normalizeHomepageContent(settings?.homepageContent);
    return personFromWiki(wiki, buildPublicIdentity(settings, homepage.profileImage));
});
