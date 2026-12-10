import { expect, test } from '@playwright/test';
import { PrismaClient } from '@prisma/client';

test('Journal shares full localized text with a customizable author signature', async ({ page, context, baseURL }, testInfo) => {
    test.skip(!process.env.DATABASE_URL || !baseURL || new URL(baseURL).hostname !== '127.0.0.1', 'Run with an isolated visual-test database.');
    test.setTimeout(120_000);
    page.setDefaultTimeout(20_000);
    const prisma = new PrismaClient();
    const prefix = 'journal-share-' + testInfo.workerIndex;
    const poemSlug = prefix + '-poem';
    const articleSlug = prefix + '-article';
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    try {
        await prisma.post.createMany({ data: [
            { slug: poemSlug, title: 'The still room', excerpt: 'Not the body.', authorName: 'Dr. Necrotix', status: 'PUBLISHED', type: 'POETRY',
                content: { text: 'First verse\nSecond line\n\nAnother stanza.', translations: {
                    bg: { title: 'Тихата стая', text: 'Първи стих\nВтори ред\n\nОще един куплет.' },
                } } },
            { slug: articleSlug, title: 'A Journal article', excerpt: 'Not the body either.', authorName: 'Dr. Necrotix', status: 'PUBLISHED', type: 'ARTICLE',
                content: { html: '<p>Anne &amp; Ben<br>Second line.</p><blockquote><p>A quotation.</p></blockquote><p>Last paragraph.</p>' } },
        ] });
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.addInitScript(() => sessionStorage.setItem('portfolioLoaded', 'true'));
        await page.goto('/blog/' + poemSlug, { waitUntil: 'domcontentloaded' });
        await page.locator('summary').filter({ hasText: /^Share$/ }).click();
        await expect(page.getByRole('button', { name: 'Share link', exact: true })).toBeVisible();
        await expect(page.getByRole('button', { name: 'Share as story', exact: true })).toBeVisible();
        await page.getByRole('button', { name: 'Copy text', exact: true }).click();
        const dialog = page.getByRole('dialog', { name: 'Copy text', exact: true });
        await expect(dialog.getByRole('textbox', { name: 'Author (optional signature)' })).toHaveValue('Dr. Necrotix');
        await dialog.getByRole('textbox', { name: 'Author (optional signature)' }).fill('Niko');
        await dialog.getByRole('button', { name: 'Copy to clipboard' }).click();
        await expect(dialog.getByRole('status')).toHaveText('Text copied.');
        expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('The still room\n\nFirst verse\nSecond line\n\nAnother stanza.\n\n— Niko');
        await page.keyboard.press('Escape');
        await expect(dialog).toBeHidden();
        await expect(page.locator('summary').filter({ hasText: /^Share$/ })).toBeFocused();
        await expect(page.getByRole('button', { name: 'Copy text', exact: true })).toBeHidden();
        await page.getByRole('button', { name: 'bg', exact: true }).click();
        await expect(page.getByRole('heading', { name: 'Тихата стая' })).toBeVisible();
        await page.locator('summary').filter({ hasText: /^Сподели$/ }).click();
        await page.getByRole('button', { name: 'Копирай текст', exact: true }).click();
        const bg = page.getByRole('dialog', { name: 'Копирай текст' });
        await bg.getByRole('textbox', { name: 'Автор (подпис по избор)' }).fill('');
        await bg.getByRole('button', { name: 'Копирай в клипборда' }).click();
        await expect(bg.getByRole('status')).toHaveText('Текстът е копиран.');
        expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('Тихата стая\n\nПърви стих\nВтори ред\n\nОще един куплет.');

        await context.clearCookies();
        await page.goto('/blog/' + articleSlug, { waitUntil: 'domcontentloaded' });
        await page.locator('summary').filter({ hasText: /^Share$/ }).click();
        await page.getByRole('button', { name: 'Copy text', exact: true }).click();
        await expect(dialog.getByRole('textbox', { name: 'Text to copy' })).toHaveValue(
            'A Journal article\n\nAnne & Ben\nSecond line.\n\nA quotation.\n\nLast paragraph.\n\n— Dr. Necrotix',
        );
        await page.evaluate(() => {
            Object.defineProperty(navigator.clipboard, 'writeText', {
                value: async () => { throw new DOMException('Denied', 'NotAllowedError'); },
            });
        });
        await dialog.getByRole('button', { name: 'Copy to clipboard' }).click();
        await expect(dialog.getByRole('alert')).toContainText('copy it manually');
        await expect(dialog.getByRole('textbox', { name: 'Text to copy' })).toBeVisible();
    } finally {
        await prisma.post.deleteMany({ where: { slug: { in: [poemSlug, articleSlug] } } });
        await prisma.$disconnect();
    }
});
