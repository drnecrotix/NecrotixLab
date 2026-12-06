import { expect, test } from '@playwright/test';

for (const theme of ['light', 'dark']) {
    test(`footer reads and animates its configured labels in ${theme}`, async ({ page }) => {
        await page.addInitScript(value => localStorage.setItem('portfolio-theme', value), theme);
        await page.route('**/api/footer-settings', route => route.fulfill({ json: {
            compactName: 'NecrotixLab custom name',
            compactSecondary: 'NecrotixLab custom second line',
            brandText: 'NecrotixLab footer',
            marquee: ['Original phrase', 'Next phrase'],
        } }));
        await page.goto('/', { waitUntil: 'domcontentloaded' });
        await expect(page.locator('html')).toHaveClass(new RegExp(`(?:^|\\s)${theme}(?:\\s|$)`));

        const labels = page.locator('[data-footer-rotating-text]');
        await expect(labels.getByText('NecrotixLab custom name', { exact: true })).toBeVisible();
        await expect(labels.getByText('NecrotixLab custom second line', { exact: true })).toBeVisible({ timeout: 5000 });
        const frames = await labels.evaluate(element => ({
            frame: element.getBoundingClientRect().height,
            phrase: element.firstElementChild?.getBoundingClientRect().height,
        }));
        expect(frames.frame).toBeGreaterThanOrEqual(frames.phrase ?? 0);

        const trigger = page.getByRole('button', { name: 'Open footer menu' });
        await trigger.click();
        const menu = page.getByRole('dialog', { name: 'Footer menu' });
        await expect(menu.getByText('NecrotixLab footer', { exact: true })).toBeVisible();
        const close = menu.getByRole('button', { name: 'Close footer menu' });
        await expect(close).toBeFocused();
        await expect.poll(async () => menu.evaluate(element => {
            const bounds = element.getBoundingClientRect();
            return bounds.left >= 20 && bounds.width < window.innerWidth && Math.abs(bounds.right - window.innerWidth) < 2;
        })).toBe(true);
        await page.keyboard.press('Escape');
        await expect(menu).toBeHidden();
        await expect(trigger).toBeFocused();
        await trigger.click();
        await expect(menu).toBeVisible();
        await page.mouse.click(7, 45);
        await expect(menu).toBeHidden();
        await expect(trigger).toBeFocused();
        await trigger.click();
        await expect(menu).toBeVisible();
        const marquee = menu.locator('[data-footer-marquee]');
        await expect(marquee).not.toHaveCSS('animation-name', 'none');
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await expect(marquee).toHaveCSS('animation-name', 'none');
        await menu.getByRole('button', { name: 'Close footer menu' }).click();
        await expect(menu).toBeHidden();
    });
}
