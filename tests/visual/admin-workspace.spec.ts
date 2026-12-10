import { expect, test, type Page } from '@playwright/test';

const email = process.env.VISUAL_ADMIN_EMAIL;
const password = process.env.VISUAL_ADMIN_PASSWORD;

async function expectNoOverflow(page: Page) {
    // Mobile Chromium can update the visual viewport a frame after setViewportSize.
    await expect.poll(() => page.locator('#admin-content').evaluate((main) => Math.max(
        main.scrollWidth - main.clientWidth,
        document.documentElement.scrollWidth - window.innerWidth,
    ))).toBeLessThanOrEqual(1);
}

test('admin workspace reflows and preserves page settings through save', async ({ page, baseURL }, testInfo) => {
    test.skip(!email || !password || !baseURL || new URL(baseURL).hostname !== '127.0.0.1', 'Run on a seeded local visual-test database only.');
    test.setTimeout(150_000);

    const now = new Date().toISOString();
    const row = {
        id: 'preview-visitor', visitorId: 'v-123', path: '/projects/a-deliberately-long-unbroken-project-slug-for-mobile',
        countryCode: 'BG', countryName: 'Bulgaria', city: 'Sliven', device: 'mobile', operatingSystem: 'Android',
        ipAddress: '2001:db8:85a3:8d3:1319:8a2e:370:7348', ipVersion: 'IPv6', ipNetwork: null,
        ipExpired: false, isLiveCurrent: true, occurredAt: now,
    };
    await page.route('**/api/admin/traffic?*', async (route) => {
        const response = await route.fetch();
        const data = await response.json();
        await route.fulfill({ response, json: { ...data, visitors: { items: [row], limit: 150 }, activity: { items: [row], total: 1, limit: 150 } } });
    });

    await page.route('**/api/media', (route) => route.fulfill({ json: [{
        id: 'favicon-fixture', fileName: 'Favicon fixture', mimeType: 'image/png',
        url: '/uploads/2026-09-30/' + 'a'.repeat(220) + '.png',
    }] }));
    await page.route('**/uploads/2026-09-30/*.png', route => route.fulfill({ path: 'public/dr-necrotix-mark.svg', contentType: 'image/svg+xml' }));

    await page.goto('/admin/login');
    await page.getByLabel('Email').fill(email!);
    await page.getByLabel('Password').fill(password!);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible({ timeout: 90_000 });
    const main = page.locator('#admin-content');
    await expectNoOverflow(page);
    await page.screenshot({ path: testInfo.outputPath('admin-dashboard.png') });
    await page.goto('/admin/experiments');
    await expect(main.getByRole('heading', { name: 'Audience & traffic' })).toBeVisible({ timeout: 30_000 });
    const activity = main.locator('.traffic-visitor-list');
    await expect(activity.getByText('Sliven')).toBeVisible({ timeout: 30_000 });
    await expect(activity.getByRole('button', { name: row.ipAddress })).toBeVisible();
    const narrow = page.viewportSize()!.width < 1024;
    if (narrow) {
        const activityRow = activity.locator('.traffic-visitor-row:not(.traffic-visitor-heading)');
        await expect(activity.locator('.traffic-visitor-heading')).toBeHidden();
        expect(await activityRow.evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1);
    } else {
        await expect(activity.getByText('IP address / details')).toBeVisible();
    }
    await expectNoOverflow(page);
    await activity.scrollIntoViewIfNeeded();
    await page.screenshot({ path: testInfo.outputPath('admin-traffic.png') });

    await page.getByRole('navigation', { name: 'Workspace shortcuts' }).getByRole('link', { name: 'Settings' }).click();
    await expect(main.getByRole('heading', { name: 'Site configuration' })).toBeVisible({ timeout: 30_000 });
    await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
    await page.getByRole('button', { name: 'Toggle light and dark mode' }).click();
    await expect(page.locator('html')).not.toHaveClass(/(?:^|\s)dark(?:\s|$)/);
    const settings = main.getByRole('navigation', { name: 'Settings sections' });
    await main.getByRole('button', { name: 'Select media' }).click();
    await main.getByRole('button', { name: /Favicon fixture/ }).click();
    await expect(main.getByRole('button', { name: 'Clear selection' })).toBeVisible();
    for (const width of (narrow ? [320, 360, 390, 430] : [1440])) {
        await page.setViewportSize({ width, height: 800 });
        await expectNoOverflow(page);
        const description = await main.getByRole('textbox', { name: 'Site description' }).boundingBox();
        const select = await main.getByRole('button', { name: 'Select media' }).boundingBox();
        expect(description!.x + description!.width).toBeLessThanOrEqual(width);
        expect(select!.x + select!.width).toBeLessThanOrEqual(width);
        await main.getByRole('button', { name: 'Select media' }).click({ trial: true });
    }
    if (narrow) {
        await settings.getByRole('combobox', { name: 'Settings section' }).selectOption('access');
    } else {
        await settings.getByRole('button', { name: 'Page availability' }).click();
    }
    const podcast = main.getByRole('combobox', { name: 'Podcast' });
    await expect(podcast).toBeVisible();
    await expectNoOverflow(page);
    const previous = await podcast.inputValue();
    const changed = previous === 'ADMIN_ONLY' ? 'PUBLIC' : 'ADMIN_ONLY';
    await podcast.selectOption(changed);
    await page.screenshot({ path: testInfo.outputPath('admin-page-settings.png') });
    await main.getByRole('button', { name: 'Save page access' }).click();
    await expect(page).toHaveURL(/section=access.*pageAccessSaved=1/);
    await page.reload();
    await expect(podcast).toHaveValue(changed);
    await podcast.selectOption(previous);
    await main.getByRole('button', { name: 'Save page access' }).click();
    await expect(main.getByRole('button', { name: 'Save page access' })).toBeEnabled();

    if (narrow) {
        await settings.getByRole('combobox', { name: 'Settings section' }).selectOption('workspace');
    } else {
        await settings.getByRole('button', { name: 'Workspace' }).click();
    }
    await expect(main.getByRole('heading', { name: 'Workspace preferences' })).toBeVisible();
    await expectNoOverflow(page);
});
