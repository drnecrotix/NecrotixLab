import { expect, test } from '@playwright/test';
import { PrismaClient } from '@prisma/client';

test('homepage shows a complete project story, with artwork above the copy on mobile', async ({ page }, testInfo) => {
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
        await expect(content.locator(':scope > section').first()).toHaveAttribute('aria-labelledby', 'home-lab-title');
        const projects = page.locator('#home-projects');
        await expect(projects.getByRole('heading', { name: 'Projects', exact: true })).toBeVisible();

        const feature = projects.locator('[data-landing-project]');
        const art = feature.locator('[data-project-art]');
        const story = feature.locator('[data-project-story]');
        // The existing hero can rehydrate after the server renders the Projects slot.
        await expect(async () => {
            await art.scrollIntoViewIfNeeded({ timeout: 1_000 });
            await expect(art).toBeInViewport({ timeout: 500 });
        }).toPass({ timeout: 12_000 });
        await expect(art.getByRole('img', { name: rows[0].title })).toBeVisible();
        await expect.poll(() => art.locator('img').evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
        await expect(feature.getByRole('heading', { name: rows[0].title })).toBeVisible();
        await expect(story.locator('[data-project-summary]')).toHaveText(rows[0].description);
        await expect(feature.getByRole('link', { name: 'View project: ' + rows[0].title })).toHaveAttribute('href', '/projects/' + rows[0].slug);
        await expect(projects.getByRole('link', { name: rows[1].title })).toHaveAttribute('href', '/projects/' + rows[1].slug);
        await expect(projects.getByRole('button')).toHaveCount(0);
        await expect(projects.locator('[data-project-track], [data-loop-copy]')).toHaveCount(0);
        await expect(feature).not.toHaveAttribute('data-project-revealed', 'true');

        const geometry = await feature.evaluate(node => {
            const art = node.querySelector('[data-project-art]')!.getBoundingClientRect();
            const image = node.querySelector('img')!;
            const story = node.querySelector('[data-project-story]')!.getBoundingClientRect();
            return {
                artWidth: art.width, artRight: art.right, artBottom: art.bottom,
                storyWidth: story.width, storyLeft: story.left, storyTop: story.top,
                viewport: document.documentElement.clientWidth, fit: getComputedStyle(image).objectFit,
            };
        });
        expect(geometry.fit).toBe('contain');
        if (geometry.viewport <= 760) {
            expect(geometry.artBottom).toBeLessThan(geometry.storyTop);
            expect(geometry.artWidth / geometry.viewport).toBeGreaterThan(.85);
        } else {
            expect(geometry.artRight).toBeLessThan(geometry.storyLeft);
            expect(geometry.artWidth).toBeGreaterThan(geometry.storyWidth);
        }
        await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
    } finally {
        await prisma.project.deleteMany({ where: { slug: { in: rows.map(row => row.slug) } } });
        await prisma.$disconnect();
    }
});
