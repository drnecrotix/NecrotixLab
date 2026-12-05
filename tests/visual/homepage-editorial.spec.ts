import { expect, test } from '@playwright/test';

for (const theme of ['light', 'dark']) {
    test(`editorial homepage shows inquiry and content shortcuts immediately in ${theme}`, async ({ page }) => {
        await page.addInitScript((value) => localStorage.setItem('portfolio-theme', value), theme);
        await page.goto('/', { waitUntil: 'domcontentloaded' });

        await expect(page.locator('html')).toHaveClass(new RegExp(`(?:^|\\s)${theme}(?:\\s|$)`));
        const hero = page.locator('#home-hero');
        await expect(hero.getByRole('heading', { level: 1 })).toBeVisible();
        await expect(hero.getByText('NecrotixLab', { exact: true })).toBeVisible();
        const inquiry = hero.locator('a[href="/contact"]');
        await expect(inquiry).toBeInViewport();
        await expect(hero.locator('a[href="/projects"], a[href="#home-projects"]')).toBeInViewport();
        await expect(hero.locator('a[href^="/blog?category="]')).toBeVisible();
        await expect(hero.locator('a[href="/gallery?kind=photography"]')).toBeVisible();
        await expect(hero.locator('a[href="/wiki"]')).toBeVisible();
        await expect(page.getByText('Loading', { exact: true })).toHaveCount(0);

        const bounds = await hero.evaluate(element => {
            const action = element.querySelector('a[href="/contact"]')!.getBoundingClientRect();
            const image = element.querySelector('[data-home-cover]');
            return { actionHeight: action.height, actionTop: action.top, imageTop: image?.getBoundingClientRect().top };
        });
        expect(bounds.actionHeight).toBeGreaterThanOrEqual(44);
        if ((page.viewportSize()?.width || 0) < 768 && bounds.imageTop !== undefined) {
            expect(bounds.actionTop).toBeLessThan(bounds.imageTop);
        }

        const dimensions = await page.evaluate(() => ({
            viewport: document.documentElement.clientWidth,
            width: document.documentElement.scrollWidth,
        }));
        expect(dimensions.width).toBeLessThanOrEqual(dimensions.viewport + 1);
    });
}
