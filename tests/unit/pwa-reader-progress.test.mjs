import assert from 'node:assert/strict';
import test from 'node:test';
import { pwaReadingProgress } from '../../src/lib/pwa-reader-progress.ts';

test('article progress starts at its header and stops at the last visible line', () => {
    assert.equal(pwaReadingProgress(80, 1880, 800), 0);
    assert.equal(pwaReadingProgress(-500, 1300, 800), 50);
    assert.equal(pwaReadingProgress(-1000, 800, 800), 100);
    assert.equal(pwaReadingProgress(-1200, 600, 800), 100);
});

test('the available viewport excludes the dock from reading progress', () => {
    assert.equal(pwaReadingProgress(-1000, 800, 680), 89);
    assert.equal(pwaReadingProgress(-1120, 680, 680), 100);
});

test('short publications remain safe when their content fits in the viewport', () => {
    assert.equal(pwaReadingProgress(20, 220, 800), 0);
    assert.equal(pwaReadingProgress(-20, 180, 800), 100);
});
