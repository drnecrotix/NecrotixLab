import { expect, test } from '@playwright/test';
import { Prisma, PrismaClient } from '@prisma/client';

test('photography filters uncropped prints and links directly to the photo page', async ({ page }, testInfo) => {
    test.skip(!process.env.DATABASE_URL, 'This test needs the isolated visual-test database');
    const prisma = new PrismaClient();
    const id = 'default';
    const original = await prisma.siteSettings.findUnique({ where: { id }, select: { galleryContent: true } });
    const title = 'Photography fixture: the quiet ridge';
    const story = 'Taken just before sunrise on a ridge above the valley.';
    const shapes = [[160, 90], [90, 160], [120, 90], [160, 90], [90, 160], [120, 90], [160, 90], [90, 160], [120, 90], [160, 90], [90, 160]];
    const galleryContent = {
        items: shapes.map((_, index) => ({
            id: 'visual-photo-' + index, slug: 'visual-photo-' + index,
            title: index === 0 ? title : 'Photography fixture ' + index, story,
            photoCategory: index === 10 ? 'Street' : index >= 7 ? '' : index % 2 === 0 ? (index === 0 ? 'Nature' : 'nature') : 'Portraits',
            tags: ['hashtag-only', 'not-a-category-' + index],
            type: 'image', creativeType: 'photography', isVisible: true, mediaUrl: '/visual-photo-' + index + '.svg',
        })),
    };
    try {
        await prisma.siteSettings.upsert({ where: { id }, update: { galleryContent }, create: { id, galleryContent } });
        await page.route(/\/visual-photo-\d+\.svg$/, async route => {
            const index = Number(route.request().url().match(/visual-photo-(\d+)\.svg$/)?.[1]);
            const [width, height] = shapes[index];
            await route.fulfill({
                contentType: 'image/svg+xml',
                body: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="#68796c"/></svg>`,
            });
        });
        await page.emulateMedia({ reducedMotion: 'no-preference' });
        await page.addInitScript(() => sessionStorage.setItem('portfolioLoaded', 'true'));
        await page.goto('/', { waitUntil: 'domcontentloaded' });

        const desktop = testInfo.project.name === 'desktop-chromium';
        if (desktop) await page.setViewportSize({ width: 1900, height: 900 });
        await expect(page.locator('#home-hero + #home-content > #home-about:first-child + #home-photography')).toHaveCount(1);
        await expect(page.locator('#home-projects, #home-journal, #home-tools')).toHaveCount(0);
        await expect(page.locator('#home-content > section:last-child')).toHaveAttribute('aria-labelledby', 'home-lab-title');
        const grid = page.locator('[data-home-photo-grid]');
        const trigger = grid.getByRole('link', { name: 'Open: ' + title });
        await expect(async () => trigger.scrollIntoViewIfNeeded({ timeout: 1500 })).toPass({ timeout: 8000 });
        await expect(grid).toHaveAttribute('data-masonry', 'true');
        const filterGroup = page.getByRole('group', { name: 'Photography filters' });
        const all = filterGroup.getByRole('button', { name: 'All categories' });
        const nature = filterGroup.getByRole('button', { name: 'Nature', exact: true });
        const portraits = filterGroup.getByRole('button', { name: 'Portraits', exact: true });
        await expect(all).toHaveAttribute('aria-pressed', 'true');
        const street = filterGroup.getByRole('button', { name: 'Street', exact: true });
        await expect(filterGroup.getByRole('button')).toHaveCount(4);
        await expect(filterGroup.getByRole('button', { name: /hashtag-only|not-a-category/ })).toHaveCount(0);
        await expect(grid.getByRole('link')).toHaveCount(desktop ? 10 : 7);
        await nature.click();
        await expect(grid).toHaveAttribute('data-photo-filter-motion', 'true');
        await expect(nature).toHaveAttribute('aria-pressed', 'true');
        await expect(nature).toBeFocused();
        await expect(grid.getByRole('link')).toHaveCount(4);
        await expect(trigger).toBeVisible();
        await portraits.click();
        await expect(grid.getByRole('link')).toHaveCount(3);
        await expect(trigger).toHaveCount(0);
        const filterTop = await filterGroup.evaluate(node => node.getBoundingClientRect().top - node.closest('section')!.getBoundingClientRect().top);
        await street.click();
        await expect(grid.getByRole('link')).toHaveCount(1);
        await expect.poll(() => filterGroup.evaluate(node => node.getBoundingClientRect().top - node.closest('section')!.getBoundingClientRect().top))
            .toBeCloseTo(filterTop, 0);
        await all.click();
        await expect(grid.getByRole('link')).toHaveCount(desktop ? 10 : 7);
        await page.getByRole('button', { name: 'Load more' }).click();
        await expect(grid.getByRole('link')).toHaveCount(shapes.length);
        await expect(grid.getByRole('link', { name: 'Open: Photography fixture 10' })).toBeVisible();
        await expect(page.getByRole('button', { name: 'Load more' })).toHaveCount(0);
        await expect.poll(() => grid.evaluate(node => getComputedStyle(node).gridTemplateColumns.split(' ').length))
            .toBe(desktop ? 3 : 2);
        if (desktop) {
            const bounds = await grid.evaluate(node => ({ width: node.getBoundingClientRect().width, left: node.getBoundingClientRect().left, viewport: innerWidth }));
            expect(bounds.width).toBeCloseTo(1320, 0);
            expect(bounds.left).toBeCloseTo((bounds.viewport - bounds.width) / 2, 0);
            expect((await trigger.boundingBox())?.width).toBeCloseTo(424, 0);
        }
        // Test an uncropped landscape, portrait and 4:3 image, even on a small phone.
        for (const [index, [width, height]] of shapes.entries()) {
            const image = grid.locator('img').nth(index);
            await image.scrollIntoViewIfNeeded();
            await expect.poll(() => image.evaluate(node => {
                const picture = node as HTMLImageElement;
                if (!picture.naturalWidth) return Number.POSITIVE_INFINITY;
                const { width: renderedWidth, height: renderedHeight } = picture.getBoundingClientRect();
                return Math.abs(renderedWidth / renderedHeight - picture.naturalWidth / picture.naturalHeight);
            })).toBeLessThan(.02);
            await expect.poll(() => image.evaluate(node => (node as HTMLImageElement).naturalWidth / (node as HTMLImageElement).naturalHeight))
                .toBeCloseTo(width / height, 2);
        }

        const dialog = page.getByRole('dialog', { name: title });
        await expect(trigger).not.toHaveAttribute('aria-haspopup', 'dialog');
        await expect(trigger).toHaveAttribute('href', '/gallery/visual-photo-0');
        if (desktop) await trigger.click();
        else await trigger.tap();
        await expect(page).toHaveURL(/\/gallery\/visual-photo-0$/);
        await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
        await expect(dialog).toHaveCount(0);
    } finally {
        await prisma.siteSettings.updateMany({ where: { id }, data: { galleryContent: original?.galleryContent ?? Prisma.DbNull } });
        await prisma.$disconnect();
    }
});
