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

        if ((page.viewportSize()?.width || 0) < 1024) {
            const profile = hero.locator('[data-home-bio]');
            const panel = hero.locator('#hero-profile-drawer');
            await expect(panel).toBeHidden();
            await profile.tap();
            await expect(panel.locator('a[href="/wiki"]')).toBeVisible();
            await expect.poll(async () => panel.evaluate(element => {
                const bounds = element.getBoundingClientRect();
                return Math.abs(bounds.left) < 2 && bounds.right < window.innerWidth - 20;
            })).toBe(true);
            await page.keyboard.press('Escape');
            await expect(panel).toBeHidden();
            await expect(profile).toBeFocused();
            await profile.tap();
            await expect(panel).toBeVisible();
            await page.mouse.click((page.viewportSize()?.width ?? 390) - 6, 40);
            await expect(panel).toBeHidden();
        } else {
            const profile = hero.locator('[data-desktop-profile]');
            await profile.press('Enter');
            await expect(profile).toHaveAttribute('aria-expanded', 'true');
            await profile.press('Escape');
            await expect(profile).toHaveAttribute('aria-expanded', 'false');
        }

        const motionLine = hero.locator('[data-hero-line] .text-shiny').first();
        await page.emulateMedia({ reducedMotion: 'no-preference' });
        await expect(motionLine).toHaveCSS('animation-name', 'text-shiny');
        await expect(hero.locator('[data-interactive-light]')).toBeAttached();
        if ((page.viewportSize()?.width || 0) >= 1024) {
            const box = await hero.boundingBox();
            if (!box) throw new Error('Hero not visible');
            await page.mouse.move(box.x + box.width * .6, box.y + box.height * .25);
            await expect.poll(async () => hero.locator('[data-interactive-light]').evaluate(node => Number(getComputedStyle(node).opacity))).toBeGreaterThan(.1);
        }
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await expect(motionLine).toHaveCSS('animation-name', 'none');

        await expect(hero.locator('[data-hero-workspace]:visible')).toHaveAttribute('href', '/projects');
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
