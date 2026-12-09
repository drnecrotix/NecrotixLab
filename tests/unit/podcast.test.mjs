import test from 'node:test';
import assert from 'node:assert/strict';
import { podcastRevolutUrl, normalizePodcastPlatforms, parsePodcastPlatformsField, podcastEpisodeDestination, MAX_PODCAST_PLATFORMS, episodeFilterHref, matchesEpisodeFilters, normalizePodcastSettings, normalizePodcastEpisode, podcastUrl, podcastImage, podcastYouTubeId, podcastEpisodeSlug, podcastIsPublished } from '../../src/lib/podcast-content.ts';

test('Podcast is disabled by default and uses the existing CMS configuration model', () => {
    assert.equal(normalizePodcastSettings(null).enabled, false);
    assert.equal(normalizePodcastSettings({ enabled: 'true' }).enabled, false);
    assert.equal(normalizePodcastSettings({ enabled: true }).enabled, true);
});

test('Necrotix Night replaces old default branding without overwriting custom settings', () => {
    const defaults = normalizePodcastSettings(null);
    const legacy = normalizePodcastSettings({
        enabled: true,
        title: 'Necrotix Unfiltered',
        description: 'Technology. Society. Human nature. Perspectives beyond the surface.',
    });
    assert.equal(defaults.title, 'Necrotix Night');
    assert.equal(legacy.title, defaults.title);
    assert.equal(legacy.description, defaults.description);
    assert.equal(normalizePodcastSettings({ description: 'After-hours conversations about technology, society, and what makes us human.' }).description, defaults.description);
    assert.equal(legacy.enabled, true);
    const custom = normalizePodcastSettings({ title: 'Indie Radio', description: 'My own intro.', cover: '/media/cover.webp' });
    assert.equal(custom.title, 'Indie Radio');
    assert.equal(custom.description, 'My own intro.');
    assert.equal(custom.cover, '/media/cover.webp');
});

test('Expanded show notes and platform URLs are optional and independently editable', () => {
    assert.equal(normalizePodcastSettings(null).about, '');
    const settings = normalizePodcastSettings({ description: 'Short intro', about: 'First line\nSecond line', spotify: 'https://open.spotify.com/show/example', apple: 'javascript:alert(1)' });
    assert.equal(settings.description, 'Short intro');
    assert.equal(settings.about, 'First line\nSecond line');
    assert.equal(settings.spotify, 'https://open.spotify.com/show/example');
    assert.equal(settings.apple, '');
});

test('Media URLs accept HTTPS or local image paths, not executable or credential-bearing URLs', () => {
    for (const value of ['javascript:alert(1)', 'http://example.org/a.mp3', 'https://user:pass@example.org/a', '//example.org/a', 'data:text/html,test']) {
        assert.equal(podcastUrl(value), '');
    }
    assert.equal(podcastUrl('https://example.org/a.mp3'), 'https://example.org/a.mp3');
    assert.equal(podcastImage('/media/art.jpg'), '/media/art.jpg');
    assert.equal(podcastImage('//example.org/a'), '');
});

test('YouTube video IDs are normalized without accepting arbitrary embed origins', () => {
    const id = 'abcdefghijk';
    assert.equal(podcastYouTubeId(id), id);
    assert.equal(podcastYouTubeId('https://www.youtube.com/watch?v=' + id), id);
    assert.equal(podcastYouTubeId('https://youtu.be/' + id), id);
    assert.equal(podcastYouTubeId('https://youtube.com.evil.example/watch?v=' + id), '');
    assert.equal(podcastYouTubeId('https://youtu.be/' + id + '/extra'), '');
});

test('Unpublished and future episodes remain unavailable publicly', () => {
    const now = new Date('2026-12-03T12:00:00Z');
    assert.equal(podcastIsPublished(normalizePodcastEpisode({ title: 'Draft' }), now), false);
    assert.equal(podcastIsPublished(normalizePodcastEpisode({ title: 'Future', published: true, date: '2026-12-04' }), now), false);
    assert.equal(podcastIsPublished(normalizePodcastEpisode({ title: 'Published', published: true, date: '2026-12-03' }), now), true);
    assert.equal(normalizePodcastEpisode({ date: '2026-02-31' }).date, '');
    assert.equal(podcastEpisodeSlug('../admin'), '');
    assert.equal(podcastEpisodeSlug('ep-001'), 'ep-001');
});

test('Threads banner is opt-in and accepts only valid HTTPS Threads profile URLs', () => {
    const defaults = normalizePodcastSettings(null);
    assert.equal(defaults.threadsBannerEnabled, false);
    assert.equal(defaults.threadsUrl, '');
    const valid = normalizePodcastSettings({ threadsBannerEnabled: true, threadsUrl: 'https://www.threads.com/@creator?x=1', threadsBannerTitle: 'Join us' });
    assert.equal(valid.threadsBannerEnabled, true);
    assert.equal(valid.threadsUrl, 'https://www.threads.com/@creator');
    assert.equal(valid.threadsBannerTitle, 'Join us');
    for (const url of ['https://threads.com.evil.example/@creator','http://threads.com/@creator','https://threads.com:444/@creator','https://threads.net/@creator/post/123','javascript:alert(1)']) {
        assert.equal(normalizePodcastSettings({ threadsUrl: url }).threadsUrl, '');
    }
    assert.equal(normalizePodcastSettings({ threadsUrl: 'https://www.threads.net/@creator' }).threadsUrl, 'https://www.threads.net/@creator');
});

test('Episode text search is Unicode-normalized and combines with the exact selected category', () => {
    const episode = { title: 'Café at night', description: 'A conversation about attention', category: 'Culture & Society' };
    assert.equal(matchesEpisodeFilters(episode, '  ATTENTION   cafe\u0301  ', 'Culture & Society'), true);
    assert.equal(matchesEpisodeFilters(episode, 'attention', 'Culture'), false);
    assert.equal(matchesEpisodeFilters(episode, 'missing night', ''), false);
    assert.equal(matchesEpisodeFilters(episode, '', ''), true);
});

test('Switching category or clearing search preserves the other filter in the episode URL', () => {
    assert.equal(episodeFilterHref('late night', 'Culture & Society'), '/podcast?q=late+night&category=Culture+%26+Society#episodes');
    assert.equal(episodeFilterHref('', 'Technology'), '/podcast?category=Technology#episodes');
    assert.equal(episodeFilterHref('night'), '/podcast?q=night#episodes');
    assert.equal(episodeFilterHref(''), '/podcast#episodes');
});

test('Listening destinations preserve order and skip blank, invalid and duplicate URLs', () => {
    const rows = [
        { label: 'No link', url: '' }, { label: '', url: 'https://other.example/show' },
        { label: 'Spotify', url: 'https://open.spotify.com/show/test', icon: 'spotify' },
        { label: 'Repeats Spotify', url: 'https://open.spotify.com/show/test', icon: 'rss' },
        { label: 'Unsafe', url: 'javascript:alert(1)' },
        { label: 'Custom', url: 'https://podcast.example/show', icon: '../elsewhere' },
    ];
    const expected = [
        { label: 'Spotify', url: 'https://open.spotify.com/show/test', icon: 'spotify' },
        { label: 'Custom', url: 'https://podcast.example/show', icon: 'link' },
    ];
    assert.deepEqual(normalizePodcastPlatforms(rows), expected);
    assert.deepEqual(parsePodcastPlatformsField(JSON.stringify(rows)), expected);
    assert.equal(parsePodcastPlatformsField('{"broken":true}'), null);
    assert.equal(parsePodcastPlatformsField('{'), null);
    assert.equal(normalizePodcastPlatforms(Array.from({length: 55}, (_, i) => ({label: 'App ' + i, url: 'https://podcast.example/' + i}))).length, MAX_PODCAST_PLATFORMS);
});

test('Legacy podcast links carry over until the owner saves a platform list', () => {
    const old = { spotify: 'https://open.spotify.com/show/test', rss: 'https://podcast.example/feed' };
    assert.deepEqual(normalizePodcastSettings(old).platforms.map(row => row.icon), ['spotify', 'rss']);
    assert.deepEqual(normalizePodcastSettings({ ...old, platforms: [] }).platforms, []);
    assert.equal(normalizePodcastSettings({ ...old, platforms: [] }).rss, old.rss);
    assert.equal(normalizePodcastSettings(old).layout, 'external');
    assert.equal(normalizePodcastSettings({ layout: 'catalog' }).layout, 'catalog');
});

test('Landing text is editable and optional links reject unsafe values', () => {
    const { landing } = normalizePodcastSettings({ landing: { eyebrow: '', listenHeading: 'Find the show', topics: 'Culture\nTechnology', showAbout: false, showEpisodes: false, photo: '/media/cover.webp', photoAlt: 'Seascape', contactUrl: '//not-local.example' } });
    assert.equal(landing.eyebrow, '');
    assert.equal(landing.listenHeading, 'Find the show');
    assert.equal(landing.topics, 'Culture\nTechnology');
    assert.equal(landing.showAbout, false);
    assert.equal(landing.showEpisodes, false);
    assert.equal(landing.photo, '/media/cover.webp');
    assert.equal(landing.photoAlt, 'Seascape');
    assert.equal(landing.contactUrl, '');
});

test('An external episode prefers the supplied platform URL and hides audio-only rows', () => {
    assert.equal(podcastEpisodeDestination(normalizePodcastEpisode({ audio: 'https://podcast.example/raw.mp3' })), null);
    assert.deepEqual(podcastEpisodeDestination(normalizePodcastEpisode({ externalUrl: 'https://podcast.example/one', externalLabel: 'Listen on Pocket Casts', spotify: 'https://open.spotify.com/episode/test' })), { label: 'Listen on Pocket Casts', url: 'https://podcast.example/one' });
    assert.equal(podcastEpisodeDestination(normalizePodcastEpisode({ youtube: 'abcdefghijk' })).url, 'https://www.youtube.com/watch?v=abcdefghijk');
});

test('The optional Revolut payment link accepts trusted HTTPS destinations only', () => {
    const personal = 'https://revolut.me/necrotix_test';
    const checkout = 'https://checkout.revolut.com/payment-link/0adc0e3c-ab44-4f33-bcc0-534ded7354ce';
    assert.equal(podcastRevolutUrl(personal), personal);
    assert.equal(podcastRevolutUrl(checkout), checkout);
    for (const url of ['', 'https://revolut.me/', 'http://revolut.me/necrotix', 'https://revolut.me.example.org/necrotix', 'https://revolut.me:8443/necrotix', 'https://checkout.revolut.com/', 'https://other.example/donate', 'https://user:pass@revolut.me/necrotix']) {
        assert.equal(podcastRevolutUrl(url), '');
    }
    assert.equal(normalizePodcastSettings(null).landing.donateUrl, '');
    assert.equal(normalizePodcastSettings({ landing: { donateUrl: personal } }).landing.donateUrl, personal);
});
