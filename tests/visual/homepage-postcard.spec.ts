import { expect, test } from '@playwright/test';
import { Prisma, PrismaClient } from '@prisma/client';

test('photography filters uncropped prints, with desktop photo pages and a compact lightbox', async ({ page }, testInfo) => {
    test.skip(!process.env.DATABASE_URL, 'This test needs the isolated visual-test database');
    const prisma = new PrismaClient();
    const id = 'default';
    const original = await prisma.siteSettings.findUnique({ where: { id }, select: { galleryContent: true } });
    const title = 'Photography fixture: the quiet ridge';
    const story = 'Taken just before sunrise on a ridge above the valley.';
    const shapes = [[160, 90], [90, 160], [120, 90], [160, 90], [90, 160], [120, 90], [160, 90], [90, 160]];
    const galleryContent = {
        items: shapes.map((_, index) => ({
            id: 'visual-photo-' + index, slug: 'visual-photo-' + index,
            title: index === 0 ? title : 'Photography fixture ' + index, story,
            photoCategory: index === 7 ? '' : index % 2 === 0 ? (index === 0 ? 'Nature' : 'nature') : 'Portraits',
            tags: ['hashtag-only', 'not-a-category-' + index],
            type: 'image', creativeType: 'photography', isVisible: true, mediaUrl: '/visual-photo-' + index + '.svg',
        })),
    };
    try {
        await prisma.siteSettings.upsert({ where: { id }, update: { galleryContent }, create: { id, galleryContent } });
        await page.route(/\/visual-photo-\d\.svg$/, async route => {
            const index = Number(route.request().url().match(/visual-photo-(\d)/)?.[1]);
            const [width, height] = shapes[index];
            await route.fulfill({
                contentType: 'image/svg+xml',
                body: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="#68796c"/></svg>`,
            });
        });
        await page.emulateMedia({ reducedMotion: 'no-preference' });
        await page.addInitScript(() => sessionStorage.setItem('portfolioLoaded', 'true'));
        await page.goto('/', { waitUntil: 'domcontentloaded' });

        if (testInfo.project.name === 'desktop-chromium') await page.setViewportSize({ width: 1900, height: 900 });
        const grid = page.locator('[data-home-photo-grid]');
        const trigger = grid.getByRole('link', { name: 'Open: ' + title });
        await expect(async () => trigger.scrollIntoViewIfNeeded({ timeout: 1500 })).toPass({ timeout: 8000 });
        await expect(grid).toHaveAttribute('data-masonry', 'true');
        const filterGroup = page.getByRole('group', { name: 'Photography filters' });
        const all = filterGroup.getByRole('button', { name: 'All categories' });
        const nature = filterGroup.getByRole('button', { name: 'Nature', exact: true });
        const portraits = filterGroup.getByRole('button', { name: 'Portraits', exact: true });
        await expect(all).toHaveAttribute('aria-pressed', 'true');
        await expect(filterGroup.getByRole('button')).toHaveCount(3);
        await expect(filterGroup.getByRole('button', { name: /hashtag-only|not-a-category/ })).toHaveCount(0);
        await expect(grid.getByRole('link')).toHaveCount(7);
        await nature.click();
        await expect(nature).toHaveAttribute('aria-pressed', 'true');
        await expect(nature).toBeFocused();
        await expect(grid.getByRole('link')).toHaveCount(4);
        await expect(trigger).toBeVisible();
        await portraits.click();
        await expect(grid.getByRole('link')).toHaveCount(3);
        await expect(trigger).toHaveCount(0);
        await all.click();
        await page.getByRole('button', { name: 'Load more' }).click();
        await expect(grid.getByRole('link')).toHaveCount(shapes.length);
        await expect(grid.getByRole('link', { name: 'Open: Photography fixture 7' })).toBeVisible();
        await expect(page.getByRole('button', { name: 'Load more' })).toHaveCount(0);
        const desktop = testInfo.project.name === 'desktop-chromium';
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
        if (desktop) {
            await expect(trigger).not.toHaveAttribute('aria-haspopup', 'dialog');
            await expect(trigger).toHaveAttribute('href', '/gallery/visual-photo-0');
            await trigger.click();
            await expect(page).toHaveURL(/\/gallery\/visual-photo-0$/);
            await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
            await expect(dialog).toHaveCount(0);
            return;
        }
        await expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');

        const close = dialog.getByRole('button', { name: 'Close', exact: true });
        for (const method of ['button', 'backdrop', 'escape'] as const) {
            if (method === 'escape') {
                await page.emulateMedia({ reducedMotion: 'reduce' });
                await trigger.press('Enter');
            } else {
                await trigger.click();
            }
            await expect(dialog).toBeVisible();
            await expect(dialog.getByRole('heading', { name: title })).toBeVisible();
            await expect(dialog.getByText(story)).toBeVisible();
            await expect(close).toBeInViewport();
            await expect(close).toHaveCSS('width', '44px');
            await expect(dialog.locator('img')).toHaveCSS('object-fit', 'contain');
            await expect.poll(() => dialog.evaluate(element => getComputedStyle(element, '::backdrop').backdropFilter)).toBe('blur(14px)');
            if (method === 'button') await close.click();
            if (method === 'backdrop') await page.mouse.click(2, 2);
            if (method === 'escape') {
                await expect(dialog.locator('[data-photo-viewer]')).toHaveCSS('animation-name', 'none');
                await page.keyboard.press('Escape');
            }
            await expect(dialog).toBeHidden();
            await expect(trigger).toBeFocused();
        }
    } finally {
        await prisma.siteSettings.updateMany({ where: { id }, data: { galleryContent: original?.galleryContent ?? Prisma.DbNull } });
        await prisma.$disconnect();
    }
});
