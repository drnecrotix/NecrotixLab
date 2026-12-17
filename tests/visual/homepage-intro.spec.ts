import { expect, test } from '@playwright/test';

test('the original Niko signature plays once and the opening slide stays intact', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const intro = page.locator('[data-home-intro]');
    await expect(intro.getByText('Niko', { exact: true })).toBeVisible();
    await expect(intro).toBeHidden();
    await expect(page.locator('#home-hero [data-hero-line]')).toHaveCount(3);
    await expect.poll(() => page.evaluate(() => sessionStorage.getItem('portfolioLoaded'))).toBe('true');
    await page.reload({ waitUntil: 'domcontentloaded' });
    const hero = page.locator('#home-hero');
    await expect(hero).toBeVisible();
    await expect(intro).toHaveCount(0);
});

test('the intro is skipped for reduced motion and anchor links', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await expect(page.locator('#home-hero')).toBeVisible();
    await expect(page.locator('[data-home-intro]')).toHaveCount(0);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/?intro-test=anchor#home-content');
    await expect(page.locator('#home-content')).toBeInViewport();
    await expect(page.locator('[data-home-intro]')).toHaveCount(0);
});

test('Escape dismisses the intro immediately', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const intro = page.locator('[data-home-intro]');
    await expect(intro).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(intro).toHaveCount(0, { timeout: 800 });
});
