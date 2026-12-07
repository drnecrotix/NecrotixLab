import { expect, test } from '@playwright/test';
import { Prisma, PrismaClient } from '@prisma/client';
import { assertMouseDragOnShelf } from './helpers/shelf-drag';

test('the postcard has a clear front and paper reverse, can flip, close and drag on the shelf', async ({ page }, testInfo) => {
    test.skip(!process.env.DATABASE_URL, 'This test needs the isolated visual-test database');
    const prisma = new PrismaClient();
    const id = 'default';
    const original = await prisma.siteSettings.findUnique({ where: { id }, select: { galleryContent: true } });
    const title = 'Postcard fixture: the quiet ridge';
    const story = 'Taken just before sunrise on a ridge above the valley.';
    const galleryContent = {
        items: Array.from({ length: 5 }, (_, index) => ({
            id: 'visual-postcard-' + index, slug: 'visual-postcard-' + index,
            title: index === 0 ? title : 'Postcard fixture ' + index, story,
            type: 'image', creativeType: 'photography', isVisible: true, mediaUrl: '/grid.svg',
        })),
    };
    try {
        await prisma.siteSettings.upsert({ where: { id }, update: { galleryContent }, create: { id, galleryContent } });
        await page.emulateMedia({ reducedMotion: 'no-preference' });
        await page.addInitScript(() => sessionStorage.setItem('portfolioLoaded', 'true'));
        await page.goto('/', { waitUntil: 'domcontentloaded' });

        if (testInfo.project.name === 'desktop-chromium') {
            await page.emulateMedia({ reducedMotion: 'reduce' });
            await assertMouseDragOnShelf(page, page.locator('[data-photo-track]'));
            await page.emulateMedia({ reducedMotion: 'no-preference' });
        }
        const trigger = page.getByRole('button', { name: 'Open: ' + title });
        for (const [width, height] of [page.viewportSize()!, { width: page.viewportSize()!.width, height: 600 }].map(size => [size.width, size.height])) {
            await page.setViewportSize({ width, height });
            const dialog = page.getByRole('dialog', { name: title });
            // The shelf's SSR button can be painted before React attaches its click handler.
            await expect(async () => {
                if (!await dialog.isVisible()) await trigger.click();
                await expect(dialog).toBeVisible({ timeout: 500 });
            }).toPass({ timeout: 12_000 });
            const face = dialog.getByRole('button', { name: 'About this work' });
            await expect(dialog).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
            await expect(dialog).toHaveCSS('overflow', 'visible');
            await expect.poll(() => dialog.evaluate(element => getComputedStyle(element, '::backdrop').backdropFilter)).toBe('blur(14px)');
            await expect(face).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
            const close = dialog.getByRole('button', { name: 'Close', exact: true });
            await expect(close).toBeInViewport();
            await expect(close).toHaveCSS('width', '44px');
            await expect(close).toHaveCSS('border-radius', '50%');
            await expect(dialog.getByRole('heading', { name: title })).toHaveCount(0);
            await expect.poll(() => face.locator('img').evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
            await face.press('+');
            await expect(face.locator('img')).not.toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, 0)');
            await face.press('0');

            await face.press('Enter');
            const scene = dialog.locator('[data-flipped]');
            await expect(scene).toHaveAttribute('data-flipped', 'true');
            await expect(scene.locator(':scope > div')).not.toHaveCSS('animation-name', 'none');
            const rotated = await scene.evaluate(node => {
                const animation = node.firstElementChild?.getAnimations().find(entry => entry instanceof CSSAnimation);
                if (!animation) return false;
                animation.pause();
                const duration = Number(animation.effect!.getTiming().duration);
                const image = node.querySelector('img')!;
                const reverse = node.querySelector('blockquote')!.parentElement!;
                const fitsViewport = (element: Element) => {
                    const { x, y, right, bottom } = element.getBoundingClientRect();
                    return x >= -1 && y >= -1 && right <= innerWidth + 1 && bottom <= innerHeight + 1;
                };
                const fit = [0, .15, .23, .35, .49, .62, .78, .9, 1].every(fraction => {
                    animation.currentTime = duration * fraction;
                    return fitsViewport(fraction < .51 ? image : reverse);
                });
                animation.finish();
                return fit;
            });
            expect(rotated).toBe(true);
            await expect(dialog.getByRole('heading', { name: title })).toBeVisible();
            await expect(dialog.getByText('About this work', { exact: true })).toHaveCount(0);
            const quote = dialog.locator('blockquote');
            await expect(quote).toHaveText(story);
            await expect(quote.locator('..')).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
            await expect(quote.locator('..')).toHaveCSS('background-image', /postcard-stock/);
            await expect(dialog.getByRole('button', { name: 'Turn back' })).toBeFocused();
            await dialog.getByRole('button', { name: 'Turn back' }).press('Enter');
            await expect(scene).toHaveAttribute('data-flipped', 'false');
            if (height === 600) await page.mouse.click(2, 2);
            else await close.click();
            await expect(dialog).toBeHidden();
            await expect(trigger).toBeFocused();
        }

        await page.emulateMedia({ reducedMotion: 'reduce' });
        await trigger.press('Enter');
        const dialog = page.getByRole('dialog', { name: title });
        await dialog.getByRole('button', { name: 'About this work' }).press('Enter');
        await expect(dialog.getByRole('heading', { name: title })).toBeVisible();
        await expect(dialog.locator('[data-flipped] > div')).toHaveCSS('animation-name', 'none');
        await page.keyboard.press('Escape');
        await expect(trigger).toBeFocused();
    } finally {
        if (original) {
            await prisma.siteSettings.update({ where: { id }, data: { galleryContent: original.galleryContent ?? Prisma.DbNull } });
        } else {
            await prisma.siteSettings.deleteMany({ where: { id } });
        }
        await prisma.$disconnect();
    }
});
