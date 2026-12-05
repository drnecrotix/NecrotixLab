import { expect, test } from '@playwright/test';

for (const theme of ['light', 'dark']) {
    test(`studio homepage shows inquiry and an accessible founder panel in ${theme}`, async ({ page }) => {
        await page.addInitScript((value) => localStorage.setItem('portfolio-theme', value), theme);
        await page.goto('/', { waitUntil: 'domcontentloaded' });

        await expect(page.locator('html')).toHaveClass(new RegExp(`(?:^|\\s)${theme}(?:\\s|$)`));
        const hero = page.locator('#home-hero');
        await expect(hero.getByRole('heading', { level: 1 })).toBeVisible();
        await expect(hero.locator('[data-home-bio]')).toBeVisible();
        const artwork = hero.locator('[data-banner-motion]');
        await expect(artwork).toBeVisible();
        await expect(artwork.locator('svg')).toBeVisible();
        const inquiry = hero.locator('a[href="/contact"]');
        await expect(inquiry).toBeInViewport();
        await expect(hero.locator('a[href="/projects"], a[href="#home-projects"]').first()).toBeInViewport();
        await expect(hero.locator('nav a[href^="/blog?category="]')).toBeVisible();
        await expect(hero.locator('nav a[href="/gallery?kind=photography"]')).toBeVisible();
        await expect(hero.locator('nav a[href="/wiki"]')).toBeVisible();
        await expect(page.getByText('Loading', { exact: true })).toHaveCount(0);

        const bounds = await hero.evaluate(element => {
            const action = element.querySelector('a[href="/contact"]')!.getBoundingClientRect();
            const image = element.querySelector('[data-home-cover]')!.getBoundingClientRect();
            const bio = element.querySelector('[data-home-bio]')!.getBoundingClientRect();
            return { actionHeight: action.height, actionTop: action.top, imageTop: image.top, imageLeft: image.left, bioTop: bio.top, bioRight: bio.right };
        });
        expect(bounds.actionHeight).toBeGreaterThanOrEqual(44);
        if ((page.viewportSize()?.width || 0) < 768) {
            expect(bounds.bioTop).toBeLessThan(bounds.imageTop);
            expect(bounds.actionTop).toBeLessThan(bounds.imageTop);
        } else {
            expect(bounds.bioRight).toBeLessThan(bounds.imageLeft);
        }

        await page.emulateMedia({ reducedMotion: 'no-preference' });
        await expect(artwork.locator('svg path').nth(1)).not.toHaveCSS('animation-name', 'none');
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await expect(artwork.locator('svg path').nth(1)).toHaveCSS('animation-name', 'none');

        const profile = hero.locator('details[data-home-bio]');
        await expect(profile.locator('a[href="/wiki"]')).toBeHidden();
        const toggle = profile.locator('summary');
        if ((page.viewportSize()?.width || 0) < 768) await toggle.tap();
        else await toggle.press('Enter');
        await expect(profile).toHaveAttribute('open', '');
        await expect(profile.locator('a[href="/wiki"]')).toBeVisible();
        await toggle.click();
        await expect(profile.locator('a[href="/wiki"]')).toBeHidden();

        const dimensions = await page.evaluate(() => ({
            viewport: document.documentElement.clientWidth,
            width: document.documentElement.scrollWidth,
        }));
        expect(dimensions.width).toBeLessThanOrEqual(dimensions.viewport + 1);
    });
}
