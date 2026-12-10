import { expect, test } from '@playwright/test';
import { PrismaClient } from '@prisma/client';

test('photo-backdrop story exports a readable card with a clickable article link in the preview', async ({ page, context, baseURL }, testInfo) => {
    test.skip(!process.env.DATABASE_URL || !baseURL || new URL(baseURL).hostname !== '127.0.0.1', 'Run with an isolated visual-test database.');
    test.setTimeout(120_000);
    page.setDefaultTimeout(20_000);
    const prisma = new PrismaClient();
    const slug = 'journal-story-preview-' + testInfo.workerIndex;
    const title = 'The Quiet Between';
    const excerpt = 'Some memories never leave. They only learn to be quiet.';
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    try {
        await prisma.post.create({ data: {
            slug, title, excerpt, authorName: 'Visual fixture', status: 'PUBLISHED', type: 'POETRY',
            content: { text: 'First line.\nSecond line.', featuredImage: '/about/arfazrll.webp' },
        } });
        await page.addInitScript(() => {
            sessionStorage.setItem('portfolioLoaded', 'true');
            const ctx = CanvasRenderingContext2D.prototype;
            const original = ctx.fillText;
            ctx.fillText = function (text, x, y, maxWidth) {
                if (this.canvas.width === 1080 && this.canvas.height === 1920) {
                    const scope = window as Window & { storyInk?: Array<{ text: string; y: number }> };
                    (scope.storyInk ??= []).push({ text, y });
                }
                return maxWidth === undefined ? original.call(this, text, x, y) : original.call(this, text, x, y, maxWidth);
            };
        });
        await page.goto('/blog/' + slug, { waitUntil: 'domcontentloaded' });
        await page.locator('summary').filter({ hasText: /^Share$/ }).click();
        await page.getByRole('button', { name: 'Share as story', exact: true }).click();
        const dialog = page.getByRole('dialog', { name: 'Share as story', exact: true });
        await expect(dialog.getByRole('radio')).toHaveCount(4);
        await expect(dialog.getByRole('link', { name: 'Download PNG' })).toBeVisible();
        await page.evaluate(() => { (window as Window & { storyInk?: unknown[] }).storyInk = []; });
        await dialog.getByText('Photo backdrop', { exact: true }).click();
        await expect(dialog.getByRole('radio', { name: 'Photo backdrop' })).toBeChecked();
        const articleLink = dialog.getByRole('link', { name: 'READ THE ARTICLE' });
        await expect(articleLink).toBeVisible();
        await expect(articleLink).toHaveAttribute('href', baseURL + '/blog/' + slug);
        await expect(articleLink).toHaveAttribute('target', '_blank');
        const preview = dialog.getByRole('img', { name: 'Story card preview' });
        const ink = await page.evaluate(() => (window as Window & { storyInk?: Array<{ text: string; y: number }> }).storyInk ?? []);
        expect(ink.map(({ text }) => text).join(' ')).toContain(excerpt);
        expect(ink.map(({ text }) => text)).toContain(title);
        expect(ink.map(({ text }) => text)).toContain('NecrotixLab.com');
        expect(ink.filter(({ y }) => y >= 1515)).toEqual([{ text: 'READ THE ARTICLE', y: 1577.5 }]);
        const bitmap = await preview.evaluate(async (element) => {
            const image = element as HTMLImageElement;
            await image.decode();
            const canvas = document.createElement('canvas');
            canvas.width = image.naturalWidth;
            canvas.height = image.naturalHeight;
            const ctx = canvas.getContext('2d')!;
            ctx.drawImage(image, 0, 0);
            const zone = ctx.getImageData(90, 1515, 540, 125);
            let maxLevel = 0;
            for (let i = 0; i < zone.data.length; i += 4) {
                maxLevel = Math.max(maxLevel, zone.data[i], zone.data[i + 1], zone.data[i + 2]);
            }
            const levelAt = (x: number, y: number) => Math.max(...ctx.getImageData(x, y, 1, 1).data.slice(0, 3));
            const rowPeak = (y: number) => Math.max(...[90, 270, 450, 630, 810, 990].map(x => levelAt(x, y)));
            const upper = Math.max(...[100, 320, 540].map(rowPeak));
            return { width: canvas.width, height: canvas.height, maxLevel, upper, lower: rowPeak(1900) };
        });
        expect(bitmap).toMatchObject({ width: 1080, height: 1920 });
        expect(bitmap.maxLevel).toBeGreaterThan(200);
        expect(bitmap.upper).toBeGreaterThan(bitmap.lower);
        expect(bitmap.lower).toBeLessThan(24);

        await dialog.getByRole('button', { name: 'Copy link for sticker' }).click();
        const linkButton = dialog.getByRole('button', { name: 'Link copied' });
        await expect(linkButton).toBeVisible();
        expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(baseURL + '/blog/' + slug);
        const downloadPromise = page.waitForEvent('download');
        await dialog.getByRole('link', { name: 'Download PNG' }).click();
        const downloaded = await downloadPromise;
        expect(downloaded.suggestedFilename()).toBe('necrotixlab-story.png');
        await downloaded.saveAs(testInfo.outputPath('photo-backdrop.png'));
        await dialog.getByText('Text', { exact: true }).click();
        await expect(dialog.getByRole('link', { name: 'Download PNG' })).toBeVisible();
        await expect(dialog.locator('[data-story-sticker-guide]')).toHaveCount(0);
        await dialog.getByRole('button', { name: 'Close', exact: true }).click();
        await expect(dialog).toBeHidden();
    } finally {
        await prisma.post.deleteMany({ where: { slug } });
        await prisma.$disconnect();
    }
});
