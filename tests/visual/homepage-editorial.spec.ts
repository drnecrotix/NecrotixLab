import { expect, test } from '@playwright/test';

for (const theme of ['light', 'dark']) {
    test(`signature homepage keeps its shortcuts and expandable profile in ${theme}`, async ({ page }) => {
        await page.addInitScript((value) => localStorage.setItem('portfolio-theme', value), theme);
        await page.goto('/', { waitUntil: 'domcontentloaded' });

        await expect(page.locator('html')).toHaveClass(new RegExp(`(?:^|\\s)${theme}(?:\\s|$)`));
        const hero = page.locator('#home-hero');
        await expect(hero.getByRole('heading', { level: 1 })).toHaveCount(1);
        await expect(hero.locator('[data-hero-line]')).toHaveCount(3);
        await expect(hero.locator('a[href="/contact"]')).toBeInViewport();
        await expect(hero.locator('a[href="/projects"], a[href="#home-projects"]').last()).toBeInViewport();
        await expect(hero.locator('nav a[href^="/blog?category="]')).toBeVisible();
        await expect(hero.locator('nav a[href="/gallery?kind=photography"]')).toBeVisible();
        await expect(hero.locator('nav a[href="/wiki"]')).toBeVisible();
        await expect(page.getByText('Loading', { exact: true })).toHaveCount(0);

        const profile = hero.locator('details[data-home-bio]');
        const profileWiki = profile.locator('a[href="/wiki"]');
        await expect(profileWiki).toBeHidden();
        const toggle = profile.locator('summary');
        if ((page.viewportSize()?.width || 0) < 768) await toggle.tap();
        else await toggle.press('Enter');
        await expect(profile).toHaveAttribute('open', '');
        await expect(profileWiki).toBeVisible();
        await toggle.click();
        await expect(profileWiki).toBeHidden();

        const motionLine = hero.locator('[data-hero-line]').first();
        await page.emulateMedia({ reducedMotion: 'no-preference' });
        await expect(motionLine).not.toHaveCSS('animation-name', 'none');
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await expect(motionLine).toHaveCSS('animation-name', 'none');

        await expect(hero.locator('[data-hero-workspace]')).toHaveAttribute('href', '/projects');
        await page.evaluate(() => {
            window.addEventListener('portfolio:toggle-chatbot', () => document.body.setAttribute('data-home-assistant-opened', ''), { once: true });
        });
        await hero.locator('[data-hero-assistant]').click();
        await expect(page.locator('body')).toHaveAttribute('data-home-assistant-opened', '');
        await expect(page.getByRole('button', { name: 'Send message' })).toBeVisible();

        const dimensions = await page.evaluate(() => ({
            viewport: document.documentElement.clientWidth,
            width: document.documentElement.scrollWidth,
        }));
        expect(dimensions.width).toBeLessThanOrEqual(dimensions.viewport + 1);
    });
}
