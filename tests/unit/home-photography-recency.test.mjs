import assert from 'node:assert/strict';
import test from 'node:test';
import { compareHomePhotoRecency } from '../../src/lib/gallery-settings.ts';

test('homepage photography uses entry creation order before manual order', () => {
    const ids = ['legacy-first', 'gallery-1796651549000-ab123', 'legacy-last', 'gallery-1796651550000-xy789'];
    assert.deepEqual(ids.map((id, order) => ({ id, order })).sort(compareHomePhotoRecency).map(item => item.id),
        [ids[3], ids[1], ids[0], ids[2]]);
});
