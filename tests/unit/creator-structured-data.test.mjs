import test from 'node:test';
import assert from 'node:assert/strict';
import { creatorPerson, creatorProfilePage, journalAuthor, serializeStructuredData } from '../../src/lib/creator-structured-data.ts';

const creator = creatorPerson({
    siteUrl: 'https://necrotixlab.com',
    name: 'Nikola Stoyanov',
    aliases: ['Nikola Stoyanov', 'Dr Necrotix', 'dr.necrotix', 'Никола Стоянов'],
    description: 'Digital creator and poet.',
    image: 'https://necrotixlab.com/uploads/portrait.jpg',
    profiles: ['https://github.com/drnecrotix', 'https://github.com/drnecrotix', '', '/profile', 'http://example.test/profile', 'https://name:password@example.test/profile'],
});

test('the Wiki, CV and a matching Journal byline reuse one creator ID', () => {
    const wiki = creatorProfilePage(creator.url, 'Personal Wiki', creator);
    const cv = creatorProfilePage('https://necrotixlab.com/resume', 'Career Dossier', creator);
    const articleAuthor = journalAuthor('Dr. Necrotix', creator);
    assert.equal(wiki.mainEntity['@id'], 'https://necrotixlab.com/wiki#person');
    assert.equal(cv.mainEntity['@id'], wiki.mainEntity['@id']);
    assert.equal(articleAuthor['@id'], wiki.mainEntity['@id']);
    assert.equal(articleAuthor.url, wiki.url);
    assert.equal(articleAuthor.name, 'Dr. Necrotix');
    assert.notEqual(wiki['@id'], cv['@id']);
});

test('preserves public profile URLs and removes invalid links and duplicate real name', () => {
    assert.deepEqual(creator.sameAs, ['https://github.com/drnecrotix']);
    assert.ok(!creator.alternateName.includes(creator.name));
    assert.equal(journalAuthor('Никола Стоянов', creator).url, creator.url);
});

test('guest or private-profile bylines are not linked to the owner', () => {
    assert.deepEqual(journalAuthor('Guest Author', creator), { '@type': 'Person', name: 'Guest Author' });
    assert.deepEqual(journalAuthor('Dr Necrotix', null), { '@type': 'Person', name: 'Dr Necrotix' });
    assert.equal(journalAuthor(' ', creator), undefined);
});

test('structured data round-trips safely without literal markup', () => {
    const payload = { headline: 'A < B & C' };
    const encoded = serializeStructuredData(payload);
    assert.ok(!encoded.includes('<'));
    assert.deepEqual(JSON.parse(encoded), payload);
});
