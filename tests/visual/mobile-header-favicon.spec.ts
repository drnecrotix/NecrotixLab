import { expect, test } from '@playwright/test';

test('short mobile header keeps Home tappable and the last menu item reachable', async ({ page, hasTouch }) => {
    await page.setViewportSize({ width: 360, height: 525 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.addInitScript(() => sessionStorage.setItem('portfolioLoaded', 'true'));
    const item = (id: string, label: string, href: string, sortOrder: number, parentId: string | null = null) =>
        ({ id, label, href, sortOrder, parentId, isVisible: true, isExternal: false, isDropdown: id === 'more', location: 'primary' });
    await page.route('**/api/navigation', route => route.fulfill({ json: [
        item('home', 'Home', '/', 10), item('projects', 'Projects', '/projects', 20),
        item('media', 'Media', '/gallery', 30), item('blog', 'Blog', '/blog', 40), item('more', 'More', '#', 50),
        item('discord', 'Discord', '/discord', 10, 'more'), item('wiki', 'Wiki', '/wiki', 20, 'more'),
        item('lab', 'The Lab', '/lab', 30, 'more'), item('services', 'Services', '/services', 40, 'more'),
        item('podcast', 'Podcast', '/podcast', 50, 'more'),
    ] }));
    await page.goto('/lab');
    const toggle = page.getByRole('button', { name: 'Toggle menu' });
    await toggle.click();
    const menu = page.getByRole('navigation', { name: 'Mobile header' });
    const home = menu.getByRole('link', { name: 'Home', exact: true });
    const bounds = await home.boundingBox();
    const toggleBounds = await toggle.boundingBox();
    expect(bounds!.y).toBeGreaterThan(toggleBounds!.y + toggleBounds!.height);
    await home.click({ trial: true });
    const podcast = menu.getByRole('link', { name: 'Podcast' });
    await podcast.scrollIntoViewIfNeeded();
    await expect(podcast).toBeInViewport();
    if (hasTouch) await home.tap();
    else await home.click();
    await expect(page).toHaveURL(/\/$/, { timeout: 30_000 });
    await expect(menu).toBeHidden();
});

test('browser favicon and installed app use separate routes', async ({ page, request }) => {
    await page.goto('/');
    const png = page.locator('link[rel="icon"][type="image/png"]');
    await expect(png).toHaveAttribute('href', /^\/browser-icon\.png\?v=\w+$/);
    const icon = await request.get((await png.getAttribute('href'))!);
    expect(icon.ok()).toBeTruthy();
    expect(icon.headers()['content-type']).toBe('image/png');
    expect(icon.headers()['cache-control']).toContain('must-revalidate');
    const bytes = await icon.body();
    expect(bytes.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
    expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([32, 32]);
    const ico = await request.get('/favicon.ico');
    expect(ico.ok()).toBeTruthy();
    expect((await ico.body()).subarray(0, 6).toString('hex')).toBe('000001000300');
    await expect(page.locator('link[rel="apple-touch-icon"]')).not.toHaveAttribute('href', /browser-icon|favicon\.ico/);
    const manifest = await (await request.get('/manifest.webmanifest')).json();
    expect(manifest.icons.every(({ src }: { src: string }) => !/browser-icon|favicon\.ico/.test(src))).toBeTruthy();
});
