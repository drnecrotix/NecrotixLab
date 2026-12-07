import { expect, test } from '@playwright/test';
import { PrismaClient } from '@prisma/client';

test('homepage links public Projects from About without a standalone showcase', async ({ page }, testInfo) => {
    test.skip(!process.env.DATABASE_URL, 'This test needs the isolated visual-test database');
    const prisma = new PrismaClient();
    const prefix = 'visual-home-deck-' + testInfo.workerIndex + '-';
    const rows = [
        { slug: prefix + 'one', title: 'Visual story: completed', description: 'First project summary', status: 'COMPLETED' as const },
        { slug: prefix + 'two', title: 'Visual story: ongoing', description: 'Second project summary', status: 'ONGOING' as const },
    ];
    try {
        await prisma.project.createMany({ data: rows.map((row, i) => ({
            ...row, sortOrder: -100 + i, publishedAt: new Date('2026-01-01'), content: { image: '/grid.svg' },
        })), skipDuplicates: true });
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.addInitScript(() => sessionStorage.setItem('portfolioLoaded', 'true'));
        await page.goto('/', { waitUntil: 'domcontentloaded' });

        const content = page.locator('#home-content');
        await expect(content.locator(':scope > section').first()).toHaveAttribute('id', 'home-about');
        await expect(content.locator(':scope > section').last()).toHaveAttribute('aria-labelledby', 'home-lab-title');
        await expect(page.locator('#home-projects, [data-landing-project]')).toHaveCount(0);
        const projects = content.locator('#home-about [data-home-about-projects]');
        await expect(projects.getByRole('heading', { name: 'Projects', exact: true })).toBeVisible();
        for (const row of rows) {
            await expect(projects.locator(`a[href="/projects/${row.slug}"]`)).toContainText(row.title);
        }
        await expect(projects.getByRole('link', { name: 'All projects' })).toHaveAttribute('href', '/projects');
    } finally {
        await prisma.project.deleteMany({ where: { slug: { in: rows.map(row => row.slug) } } });
        await prisma.$disconnect();
    }
});
