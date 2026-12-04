import test from 'node:test';
import assert from 'node:assert/strict';
import { podcastCatalog } from '../../src/lib/podcast-catalog.ts';

const episode = (title, date, category = '') => ({ title, date, category, description: 'Episode notes', updatedAt: new Date(date || '2026-01-01') });
const episodes = [episode('За границите', '2026-02-01', 'Психология'), episode('Pilot', '2026-01-01', 'Общество'), episode('Unscheduled', '')];

test('catalog accepts case-insensitive search and only valid categories', () => {
    assert.equal(podcastCatalog(episodes, { q:'  ГРАНИЦИТЕ ' }).matches[0].title, 'За границите');
    assert.equal(podcastCatalog(episodes, { category:'Общество' }).matches[0].title, 'Pilot');
    assert.equal(podcastCatalog(episodes, { category:['invalid'] }).category, '');
    assert.equal(podcastCatalog(episodes, { q:'not here' }).matches.length, 0);
});

test('oldest order keeps undated content last without mutating incoming episodes', () => {
    assert.deepEqual(podcastCatalog(episodes, { sort:'oldest' }).matches.map(e => e.title), ['Pilot', 'За границите', 'Unscheduled']);
    assert.equal(episodes[0].title, 'За границите');
    assert.equal(podcastCatalog(episodes, {}).sort, 'newest');
});
