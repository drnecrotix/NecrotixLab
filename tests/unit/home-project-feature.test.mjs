import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeHomeProjectFeature, readHomeProjectFeature, selectFeaturedProjects } from '../../src/lib/home-project-feature.ts';

test('features a valid public pin or the newest completed record, then the newest supporting projects', () => {
    const rows = [
        { slug: 'future', title: 'Private', status: 'planned' },
        { slug: 'new', title: 'New', status: 'ongoing' },
        { slug: 'finished', title: 'Done', status: 'completed' },
        { slug: 'another', title: 'Another', status: 'completed' },
    ];
    assert.deepEqual(selectFeaturedProjects(rows, 'future', 5).map(row => row.slug), ['finished', 'new', 'another']);
    assert.deepEqual(selectFeaturedProjects(rows, 'another', 2).map(row => row.slug), ['another', 'new']);
    assert.deepEqual(selectFeaturedProjects(rows, '', 1).map(row => row.slug), ['finished']);
});

test('feature controls never accept a URL as a slug and collapse story text', () => {
    assert.equal(normalizeHomeProjectFeature({ slug: '//other.example' }).slug, '');
    assert.equal(normalizeHomeProjectFeature({ roleEn: ' Build\n and test ' }).roleEn, 'Build and test');
    const form = new FormData();
    assert.equal(readHomeProjectFeature(form), undefined);
    form.set('homeProjectFeatureEdited', '1');
    form.set('homeFeaturedProjectSlug', 'client-project');
    assert.equal(readHomeProjectFeature(form).slug, 'client-project');
    form.set('homeFeaturedProjectSlug', '../blog');
    assert.throws(() => readHomeProjectFeature(form), /valid featured project slug/);
});
