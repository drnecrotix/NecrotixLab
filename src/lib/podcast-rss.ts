// Deliberately narrow Spotify/Anchor RSS importer. No XML entity expansion or remote redirects.
import { podcastUrl } from './podcast-content';

export function spotifyFeedUrl(raw: string): string {
    const safe = podcastUrl(raw);
    if (!safe) return '';
    const u = new URL(safe);
    return ['anchor.fm', 'www.anchor.fm', 'podcasters.spotify.com', 'creators.spotify.com'].includes(u.hostname)
        && !u.port && /^\/s\/[A-Za-z0-9_-]+\/podcast\/rss\/?$/.test(u.pathname) && !u.search && !u.hash ? u.href : '';
}

const entities: Record<string, string> = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'", '&#39;': "'" };

function decode(raw: string): string {
    return raw.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
        .replace(/&(?:amp|lt|gt|quot|apos|#39);/g, (entity) => entities[entity] || entity).trim();
}

function tag(xml: string, name: string) {
    return decode(new RegExp('<' + name + '(?:\\s[^>]*)?>([\\s\\S]*?)<\\/' + name + '>', 'i').exec(xml)?.[1] || '');
}

function attribute(xml: string, name: string) {
    const match = new RegExp('(?:^|\\s)' + name + '\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\')', 'i').exec(xml);
    return decode(match?.[1] || match?.[2] || '');
}

export function parsePodcastRss(xml: string) {
    if (xml.length > 4_000_000 || /<!DOCTYPE|<!ENTITY/i.test(xml) || !/<rss(?:\s|>)/i.test(xml)) throw new Error('Unsupported or oversized RSS feed.');
    return Array.from(xml.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi)).slice(0, 100).flatMap((match) => {
        const item = match[1];
        const title = tag(item, 'title');
        const enclosure = /<enclosure\b([^>]*)>/i.exec(item)?.[1] || '';
        const audio = podcastUrl(attribute(enclosure, 'url'));
        const guid = (tag(item, 'guid') || audio).slice(0, 2048);
        if (!title || !audio || !guid) return [];
        const date = Date.parse(tag(item, 'pubDate'));
        const cover = podcastUrl(attribute(/<itunes:image\b([^>]*)>/i.exec(item)?.[1] || '', 'href'));
        const link = podcastUrl(tag(item, 'link'));
        return [{
            title, audio, sourceGuid: guid, date: Number.isFinite(date) ? new Date(date).toISOString().slice(0, 10) : '',
            duration: tag(item, 'itunes:duration'), description: tag(item, 'description').replace(/<[^>]*>/g, ' '),
            cover, spotify: link && new URL(link).hostname === 'open.spotify.com' ? link : '',
        }];
    });
}

export async function fetchPodcastRss(raw: string) {
    const url = spotifyFeedUrl(raw);
    if (!url) throw new Error('Use the original Spotify for Creators / Anchor RSS URL.');
    const response = await fetch(url, { redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(15000), headers: { Accept: 'application/rss+xml, application/xml, text/xml' } });
    if (!response.ok || !response.body) throw new Error('RSS feed could not be downloaded.');
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let size = 0;
    let xml = '';
    try {
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            size += value.byteLength;
            if (size > 4_000_000) throw new Error('RSS feed is too large.');
            xml += decoder.decode(value, { stream: true });
        }
        xml += decoder.decode();
    } finally { await reader.cancel().catch(() => undefined); }
    return parsePodcastRss(xml);
}
