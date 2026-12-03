import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizePodcastSettings, normalizePodcastEpisode, podcastUrl, podcastImage, podcastYouTubeId, podcastEpisodeSlug, podcastIsPublished } from '../../src/lib/podcast-content.ts';

test('Podcast is disabled by default and uses the existing CMS configuration model', () => {
    assert.equal(normalizePodcastSettings(null).enabled, false);
    assert.equal(normalizePodcastSettings({ enabled: 'true' }).enabled, false);
    assert.equal(normalizePodcastSettings({ enabled: true }).enabled, true);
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
