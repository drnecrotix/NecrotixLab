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

    const longPolicy = "default-src 'self'; " + "script-src 'self' https://example.test/; ".repeat(24);
    const csp = { id: 'csp', category: 'Browser protection', label: 'Content Security Policy', status: 'ok', summary: longPolicy,
        detail: 'The header is present.', impact: 'Controls allowed script sources.', resolution: ['Review the header.'] };
    await page.route('**/api/admin/site-health', (route) => route.fulfill({ json: {
        status: 'ok', securityStatus: 'ok', securityScore: 100, health: [{ ...csp, id: 'database', label: 'Database', summary: '10 ms' }], security: [csp],
        runtime: { version: 'test', uptimeSeconds: 1, memoryMb: 1, node: 'test' }, logRetentionDays: 7, checkedAt: now,
    } }));
    await page.route('**/api/admin/update-check?*', (route) => route.fulfill({ json: { ok: true, state: 'current', message: 'Already up to date.' } }));

    await page.goto('/admin/login');
    await page.getByLabel('Email').fill(email!);
    await page.getByLabel('Password').fill(password!);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible({ timeout: 90_000 });
    const main = page.locator('#admin-content');
    await expectNoOverflow(page);
    await page.screenshot({ path: testInfo.outputPath('admin-dashboard.png') });
    const security = main.getByRole('region', { name: 'Security', exact: true });
    await expect(security.getByText('Content Security Policy')).toBeVisible();
    await expect(security.getByText('Passed', { exact: true })).toBeVisible();
    await expect(security.getByText("default-src", { exact: false })).toHaveCount(0);
    expect((await security.boundingBox())!.height).toBeLessThan(275);
    await security.evaluate((panel) => panel.scrollIntoView({ block: 'center' }));
    await page.screenshot({ path: testInfo.outputPath('admin-operations.png'), style: 'nextjs-portal{display:none!important}' });
    await security.getByRole('link', { name: 'Open Security' }).click();
    await expect(main.getByRole('heading', { name: 'Security Center' })).toBeVisible();
    await expect(main.getByText("default-src", { exact: false })).toBeHidden();
    await main.getByText('Technical details', { exact: true }).click();
    await expect(main.getByLabel('Technical value: Content Security Policy')).toHaveText(longPolicy.trim());
    await expectNoOverflow(page);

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
    const section = async (id: string, label: string) => {
        if (narrow) await settings.getByRole('combobox', { name: 'Settings section' }).selectOption(id);
        else await settings.getByRole('button', { name: label }).click();
        await expect(page).toHaveURL(new RegExp(`section=${id}$`));
        await expectNoOverflow(page);
    };

    // An invalid draft in Regional must not block or leak into another section.
    await section('regional', 'Regional');
    const locale = main.getByRole('textbox', { name: 'Locale' });
    const timezone = main.getByRole('textbox', { name: 'Timezone' });
    const previousLocale = await locale.inputValue();
    const previousTimezone = await timezone.inputValue();
    const draftLocale = previousLocale === 'bg' ? 'en-GB' : 'bg';
    await locale.fill(draftLocale);
    await timezone.fill('Not/AZone');
    await main.getByRole('button', { name: 'Save settings' }).click();
    await expect(main.getByRole('alert')).toContainText('Enter a timezone');
    await expect(timezone).toHaveAttribute('aria-invalid', 'true');
    await expect(locale).toHaveValue(draftLocale);
    await section('contact', 'Contact');
    // Keep an unrelated draft and verify that visiting the section does not lose it.
    const phone = main.getByRole('textbox', { name: 'Phone' });
    await phone.fill('test draft');
    await section('social', 'Social profiles');
    await expect(main.getByRole('textbox', { name: 'Instagram' })).toBeVisible();
    await section('appearance', 'Appearance');
    await expect(main.getByRole('button', { name: 'Night' })).toBeVisible();
    await section('identity', 'Identity');
    const descriptionField = main.getByRole('textbox', { name: 'Site description' });
    await expect(main.getByRole('button', { name: 'Clear selection' })).toBeVisible();
    const savedDescription = await descriptionField.inputValue();
    await descriptionField.fill(savedDescription ? '' : 'Temporary visual test description');
    await main.getByRole('button', { name: 'Save settings' }).click();
    await expect(main.getByText('Settings saved.', { exact: true })).toBeVisible();
    await section('regional', 'Regional');
    await expect(locale).toHaveValue(draftLocale);
    await expect(timezone).toHaveValue('Not/AZone');
    await main.getByRole('button', { name: 'Discard changes' }).click();
    await expect(locale).toHaveValue(previousLocale);
    await expect(timezone).toHaveValue(previousTimezone);
    await section('contact', 'Contact');
    await expect(phone).toHaveValue('test draft');
    await main.getByRole('button', { name: 'Discard changes' }).click();
    await section('identity', 'Identity');
    await page.reload();
    await expect(descriptionField).toHaveValue(savedDescription ? '' : 'Temporary visual test description');
    await section('access', 'Page availability');
    const podcast = main.getByRole('combobox', { name: 'Podcast' });
    await expect(podcast).toBeVisible();
    await expectNoOverflow(page);
    const previous = await podcast.inputValue();
    const changed = previous === 'ADMIN_ONLY' ? 'PUBLIC' : 'ADMIN_ONLY';
    await podcast.selectOption(changed);
    await page.screenshot({ path: testInfo.outputPath('admin-page-settings.png'), style: 'nextjs-portal{display:none!important}' });
    await main.getByRole('button', { name: 'Save page access' }).click();
    await expect(main.getByText('Page access saved.', { exact: true })).toBeVisible();
    await page.reload();
    await expect(podcast).toHaveValue(changed);
    await podcast.selectOption(previous);
    await main.getByRole('button', { name: 'Save page access' }).click();
    await expect(main.getByText('Page access saved.', { exact: true })).toBeVisible();

    await section('workspace', 'Workspace');
    await expect(main.getByRole('heading', { name: 'Workspace preferences' })).toBeVisible();
    await expectNoOverflow(page);
    const originalWidth = page.viewportSize()!.width;
    for (const width of (narrow ? [320, 390] : [768, 1024, 1280, 1581])) {
        await page.setViewportSize({ width, height: 800 });
        await expectNoOverflow(page);
    }
    await page.setViewportSize({ width: originalWidth, height: 800 });
    if (narrow) await page.getByText('NecrotixLab Admin', { exact: true }).filter({ visible: true }).click();
    const search = page.getByRole('searchbox', { name: 'Find an admin page' }).filter({ visible: true });
    await search.fill('WhatsApp');
    await page.getByRole('link', { name: 'Settings › Contact' }).filter({ visible: true }).click();
    await expect(main.getByRole('textbox', { name: 'WhatsApp username' })).toBeVisible();
    await expect(page).toHaveURL(/section=contact$/);
    await page.goBack();
    await expect(main.getByRole('heading', { name: 'Workspace preferences' })).toBeVisible();
});
