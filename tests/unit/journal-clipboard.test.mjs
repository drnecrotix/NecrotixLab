import test from 'node:test';
import assert from 'node:assert/strict';
import { formatJournalClipboard } from '../../src/lib/journal-clipboard.ts';

test('copies the full poem and keeps verse and stanza breaks', () => {
    assert.equal(
        formatJournalClipboard(' Заглавие ', 'Ред едно\r\nРед две\r\n\r\n  Нов куплет. ', ' Д-р   Некротикс '),
        'Заглавие\n\nРед едно\nРед две\n\n  Нов куплет.\n\n— Д-р Некротикс',
    );
});

test('omitting the signature does not add a trailing separator or byline', () => {
    assert.equal(formatJournalClipboard('Title', 'Body', '  '), 'Title\n\nBody');
    assert.equal(formatJournalClipboard('Title', '', 'Author'), 'Title\n\n— Author');
});
