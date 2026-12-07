import { expect, test } from '@playwright/test';
import { PrismaClient } from '@prisma/client';
import { assertMouseDragOnShelf } from './helpers/shelf-drag';

test('Journal books reveal their own published excerpts and source links', async ({ page }, testInfo) => {
    test.skip(!process.env.DATABASE_URL, 'This test needs the isolated visual-test database');
    const prisma = new PrismaClient();
    const prefix = 'visual-journal-' + testInfo.workerIndex + '-';
    const poem = { slug: prefix + 'poem', title: 'Journal shelf: poem', quote: 'First line of the test poem.' };
    const thought = { slug: prefix + 'thought', title: 'Journal shelf: thought', quote: 'The exact quote from the thought.' };
    const draft = { slug: prefix + 'draft', title: 'Journal shelf: private draft' };
    const extras = [1, 2, 3].map(index => ({
        slug: prefix + 'extra-' + index,
        title: 'Journal shelf: volume ' + index,
        authorName: 'Visual fixture',
        status: 'PUBLISHED' as const,
        type: 'THOUGHT' as const,
        publishedAt: new Date(Date.UTC(2026, 0, index)),
        content: { html: '<p>Another entry.</p>' },
    }));
    try {
        await prisma.post.createMany({ data: [
            { slug: poem.slug, title: poem.title, authorName: 'Visual fixture', status: 'PUBLISHED', type: 'POETRY', content: { text: poem.quote } },
            { slug: thought.slug, title: thought.title, publishedAt: new Date('2026-01-05'), authorName: 'Visual fixture', status: 'PUBLISHED', type: 'THOUGHT', content: { html: '<blockquote><p>' + thought.quote + '</p></blockquote>' } },
            ...extras,
            { slug: draft.slug, title: draft.title, authorName: 'Visual fixture', status: 'DRAFT', type: 'POETRY', content: { html: '<p>Draft content.</p>' } },
        ] });
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.addInitScript(() => sessionStorage.setItem('portfolioLoaded', 'true'));
        await page.goto('/', { waitUntil: 'load' });
        await expect(page.locator('#home-journal')).toHaveCSS('border-top-width', '0px');
        const publications = page.locator('#home-journal a[href="/blog"]');
        await expect(publications).toHaveCount(1);
        await expect(publications.locator('svg')).toHaveCount(0);
        const about = page.locator('#home-about');
        const verse = about.locator('[data-home-poetry]');
        await expect(verse.getByRole('heading', { name: 'Poetry from the Journal' })).toBeVisible();
        await expect(verse.getByRole('link', { name: poem.title })).toHaveAttribute('href', '/blog/' + poem.slug);
        await expect(verse.getByRole('link')).toHaveCount(1);
        await expect(verse).not.toContainText(poem.quote);
        await expect(verse).not.toContainText(draft.title);
        await expect(about.locator('[data-home-poetry] + div').getByRole('heading', { name: 'GitHub' })).toBeVisible();
        const shelf = page.locator('[data-journal-library]');
        const poetryBook = shelf.getByRole('button', { name: /Journal shelf: poem/ });
        const thoughtBook = shelf.getByRole('button', { name: /Journal shelf: thought/ });
        const pages = shelf.locator('[data-journal-pages]');
        await expect(pages).toHaveCount(0);
        await expect(shelf.getByRole('button', { name: /private draft/ })).toHaveCount(0);

        const track = shelf.locator('[data-book-track]');
        const originals = track.locator('button:not([data-shelf-copy])');
        await expect(originals).toHaveCount(5);
        await expect(track).toHaveAttribute('data-shelf-loop', '');
        await track.scrollIntoViewIfNeeded();
        const size = await track.evaluate(node => {
            const books = [...node.querySelectorAll('button:not([data-shelf-copy])')];
            const edge = node.getBoundingClientRect().right;
            return {
                ratio: books[0].getBoundingClientRect().width / node.clientWidth,
                wholeCovers: books.filter(book => book.getBoundingClientRect().right <= edge + 1 && book.getBoundingClientRect().left >= node.getBoundingClientRect().left - 1).length,
            };
        });
        if ((page.viewportSize()?.width ?? 0) <= 600) {
            expect(size.ratio).toBeGreaterThan(.42);
            expect(size.wholeCovers).toBe(2);
            await expect(poetryBook.getByText(poem.title, { exact: true })).toHaveCSS('font-size', /^(1[6-9]|2[0-9])(?:\.\d+)?px$/);
        } else {
            expect(size.wholeCovers).toBe(4);
        }
        const patterns = await originals.evaluateAll(books => books.map(book => book.getAttribute('data-pattern')));
        expect(new Set(patterns).size).toBe(5);
        await expect(shelf.getByRole('button', { name: 'Next books' })).toHaveCount(0);
        await expect(shelf.getByRole('button', { name: 'Previous books' })).toHaveCount(0);
        await expect(track.locator('button svg')).toHaveCount(0);
        const beginning = await track.evaluate(node => node.scrollLeft);
        await track.press('ArrowLeft');
        await expect.poll(() => track.evaluate(node => node.scrollLeft)).toBeGreaterThan(beginning + 20);
        await track.press('ArrowRight');
        await expect.poll(() => track.evaluate((node, at) => Math.abs(node.scrollLeft - at), beginning)).toBeLessThan(3);

        if (testInfo.project.name === 'desktop-chromium') await assertMouseDragOnShelf(page, track);
        await poetryBook.click();
        const reader = page.getByRole('dialog', { name: poem.title });
        await expect(reader).toBeVisible();
        await expect(reader.locator('blockquote')).toHaveText(poem.quote);
        await expect(reader.getByRole('link', { name: 'Read more', exact: true })).toHaveAttribute('href', '/blog/' + poem.slug);
        await expect(reader.locator('blockquote + a')).toHaveText('Read more');
        await page.keyboard.press('Escape');
        await expect(reader).toBeHidden();
        await expect(poetryBook).toBeFocused();
        await thoughtBook.press('Enter');
        const secondReader = page.getByRole('dialog', { name: thought.title });
        await expect(secondReader).toBeVisible();
        await expect(secondReader.locator('blockquote')).toHaveText(thought.quote);
        await expect(secondReader.getByRole('link', { name: 'Read more', exact: true })).toHaveAttribute('href', '/blog/' + thought.slug);
        await expect(pages).toHaveCSS('animation-name', 'none');
        const close = secondReader.getByRole('button', { name: 'Close', exact: true });
        await expect(close).toBeVisible();
        await expect(close).toHaveCSS('width', '44px');
        await close.click();
        await expect(thoughtBook).toBeFocused();
        await expect(pages).toHaveCount(0);
        await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
    } finally {
        await prisma.post.deleteMany({ where: { slug: { in: [poem.slug, thought.slug, draft.slug, ...extras.map(extra => extra.slug)] } } });
        await prisma.$disconnect();
    }
});
