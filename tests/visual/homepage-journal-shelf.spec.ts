import { expect, test } from '@playwright/test';
import { PrismaClient } from '@prisma/client';

test('Journal books reveal their own published excerpts and source links', async ({ page }, testInfo) => {
    test.skip(!process.env.DATABASE_URL, 'This test needs the isolated visual-test database');
    const prisma = new PrismaClient();
    const prefix = 'visual-journal-' + testInfo.workerIndex + '-';
    const poem = { slug: prefix + 'poem', title: 'Journal shelf: poem', quote: 'First line of the test poem.' };
    const thought = { slug: prefix + 'thought', title: 'Journal shelf: thought', quote: 'The exact quote from the thought.' };
    const draft = { slug: prefix + 'draft', title: 'Journal shelf: private draft' };
    try {
        await prisma.post.createMany({ data: [
            { slug: poem.slug, title: poem.title, authorName: 'Visual fixture', status: 'PUBLISHED', type: 'POETRY', content: { text: poem.quote } },
            { slug: thought.slug, title: thought.title, authorName: 'Visual fixture', status: 'PUBLISHED', type: 'THOUGHT', content: { html: '<blockquote><p>' + thought.quote + '</p></blockquote>' } },
            { slug: draft.slug, title: draft.title, authorName: 'Visual fixture', status: 'DRAFT', type: 'THOUGHT', content: { html: '<p>Draft content.</p>' } },
        ] });
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.addInitScript(() => sessionStorage.setItem('portfolioLoaded', 'true'));
        await page.goto('/', { waitUntil: 'load' });
        const shelf = page.locator('[data-journal-library]');
        const poetryBook = shelf.getByRole('button', { name: /Journal shelf: poem/ });
        const thoughtBook = shelf.getByRole('button', { name: /Journal shelf: thought/ });
        const pages = shelf.locator('[data-journal-pages]');
        await expect(pages).toHaveCount(0);
        await expect(shelf.getByRole('button', { name: /private draft/ })).toHaveCount(0);

        await poetryBook.click();
        await expect(poetryBook).toHaveAttribute('aria-expanded', 'true');
        await expect(pages.locator('blockquote')).toHaveText(poem.quote);
        await expect(pages.getByRole('link')).toHaveAttribute('href', '/blog/' + poem.slug);
        await thoughtBook.press('Enter');
        await expect(poetryBook).toHaveAttribute('aria-expanded', 'false');
        await expect(thoughtBook).toHaveAttribute('aria-expanded', 'true');
        await expect(pages.locator('blockquote')).toHaveText(thought.quote);
        await expect(pages.getByRole('link')).toHaveAttribute('href', '/blog/' + thought.slug);
        await expect(pages).toHaveCSS('animation-name', 'none');
        await thoughtBook.press('Space');
        await expect(pages).toHaveCount(0);
        await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
    } finally {
        await prisma.post.deleteMany({ where: { slug: { in: [poem.slug, thought.slug, draft.slug] } } });
        await prisma.$disconnect();
    }
});
