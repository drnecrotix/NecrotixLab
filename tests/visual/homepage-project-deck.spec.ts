import { expect, test } from '@playwright/test';
import { PrismaClient } from '@prisma/client';

test('illustrated project rail follows horizontal movement and keeps the selected link in sync', async ({ page }, testInfo) => {
    test.skip(!process.env.DATABASE_URL, 'This test needs the isolated visual-test database');
    const prisma = new PrismaClient();
    const prefix = 'visual-home-deck-' + testInfo.workerIndex + '-';
    const rows = [
        { slug: prefix + 'one', title: 'Visual deck: completed', description: 'First project summary', status: 'COMPLETED' as const },
        { slug: prefix + 'two', title: 'Visual deck: ongoing', description: 'Second project summary', status: 'ONGOING' as const },
    ];
    try {
        await prisma.project.createMany({ data: rows.map((row, i) => ({
            ...row, sortOrder: -100 + i, publishedAt: new Date('2026-01-01'), content: { image: '/grid.svg' },
        })), skipDuplicates: true });
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.addInitScript(() => sessionStorage.setItem('portfolioLoaded', 'true'));
        await page.goto('/', { waitUntil: 'domcontentloaded' });

        const rail = page.locator('[data-project-track]');
        const deck = page.locator('[data-project-deck]');
        const current = rail.locator('[data-current=true]');
        const target = rail.locator(':scope > div').filter({ hasText: rows[1].title });
        await expect(target).toHaveCount(1);

        // SSR already shows the first title. Wait for ProjectDeck's first
        // client layout pass before issuing a scroll so hydration cannot reset it.
        await expect(target).toHaveAttribute('style', /--tilt:/, { timeout: 15_000 });
        await rail.scrollIntoViewIfNeeded();
        await expect(current.getByRole('link', { name: 'View project: ' + rows[0].title })).toHaveAttribute('href', '/projects/' + rows[0].slug);
        await expect(deck.getByText(rows[0].description, { exact: true })).toHaveCount(0);
        await expect(deck.getByRole('button')).toHaveCount(0);
        await expect(deck.locator('a')).toHaveCount(2);
        await expect(rail.locator('a')).toHaveCount(2);
        await expect(rail.locator('[data-project-console]')).toHaveCount(2);
        await target.evaluate(slide => {
            const rail = slide.parentElement;
            if (!(slide instanceof HTMLElement) || !rail) throw new Error('Project slide has no scroll track');
            rail.scrollTo({ left: slide.offsetLeft + (slide.offsetWidth - rail.clientWidth) / 2, behavior: 'instant' });
        });
        await expect(current.getByRole('link', { name: 'View project: ' + rows[1].title })).toHaveAttribute('href', '/projects/' + rows[1].slug);
        await expect(current.locator('figure > figcaption [data-project-name]')).toHaveText(rows[1].title);
        await expect(current.locator('figure > figcaption [data-project-status]')).toHaveText('In progress');
        await expect(current.locator('figure > figcaption')).toBeVisible();
        await expect(deck.getByText(rows[1].description, { exact: true })).toHaveCount(0);
        await rail.press('Home');
        await expect(current.getByRole('link', { name: 'View project: ' + rows[0].title })).toHaveAttribute('href', '/projects/' + rows[0].slug);
        await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
    } finally {
        await prisma.project.deleteMany({ where: { slug: { in: rows.map(row => row.slug) } } });
        await prisma.$disconnect();
    }
});
