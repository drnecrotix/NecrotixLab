import { expect, test } from '@playwright/test';
import { PrismaClient } from '@prisma/client';

test('homepage links public Journey entries from About without a book shelf', async ({ page }, testInfo) => {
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
        await expect(page.locator('#home-journal, [data-journal-library]')).toHaveCount(0);
        const about = page.locator('#home-about');
        const verse = about.locator('[data-home-journey]');
        await expect(verse.getByRole('heading', { name: 'Journey' })).toBeVisible();
        await expect(verse.getByRole('link', { name: new RegExp(poem.title) })).toHaveAttribute('href', '/blog/' + poem.slug);
        await expect(verse.getByRole('link')).toHaveCount(5);
        await expect(verse).not.toContainText(poem.quote);
        await expect(verse).not.toContainText(draft.title);
    } finally {
        await prisma.post.deleteMany({ where: { slug: { in: [poem.slug, thought.slug, draft.slug, ...extras.map(extra => extra.slug)] } } });
        await prisma.$disconnect();
    }
});
