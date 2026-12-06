import { expect, test } from '@playwright/test';
import { PrismaClient } from '@prisma/client';

test('homepage project rail follows horizontal movement and keeps project information in sync', async ({ page }, testInfo) => {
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
        const details = page.locator('[data-project-readout]');
        await expect(details.getByRole('heading', { name: rows[0].title })).toBeVisible();
        await expect(details.getByText(rows[0].description, { exact: true })).toBeVisible();
        await rail.evaluate(node => node.scrollTo({ left: node.scrollWidth, behavior: 'instant' }));
        await expect(details.getByRole('heading', { name: rows[1].title })).toBeVisible();
        await expect(details.getByText(rows[1].description, { exact: true })).toBeVisible();
        await expect(details.locator('a').first()).toHaveAttribute('href', '/projects/' + rows[1].slug);
        await rail.press('Home');
        await expect(details.getByRole('heading', { name: rows[0].title })).toBeVisible();
        await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
    } finally {
        await prisma.project.deleteMany({ where: { slug: { in: rows.map(row => row.slug) } } });
        await prisma.$disconnect();
    }
});
