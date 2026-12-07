import { expect, test } from '@playwright/test';

test('About stays separate from the signature opening and has one clear contact action', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.addInitScript(() => sessionStorage.setItem('portfolioLoaded', 'true'));
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    const about = page.locator('#home-about');
    await expect(about).toHaveAttribute('aria-labelledby', 'home-about-title');
    await expect(page.locator('#home-hero [data-hero-line]')).toHaveCount(3);
    await expect(page.locator('#home-content > #home-about:first-child')).toHaveCount(1);
    await expect(about.getByRole('heading', { name: 'About', exact: true })).toBeVisible();
    const contact = about.getByRole('link', { name: 'Tell me about your project' });
    await expect(contact).toHaveAttribute('href', '/contact');
    await expect(contact.locator('svg')).toHaveCount(0);
    await expect(contact).toHaveCSS('border-radius', '40px');
    await expect(contact).toHaveCSS('background-color', 'rgb(151, 234, 144)');
    expect(await contact.evaluate(node => Math.abs(node.getBoundingClientRect().width - (node.parentElement!.clientWidth
        - parseFloat(getComputedStyle(node.parentElement!).paddingLeft) - parseFloat(getComputedStyle(node.parentElement!).paddingRight))))).toBeLessThan(2);
    await expect.poll(() => contact.locator('[aria-hidden="true"]').evaluate(node => parseFloat(getComputedStyle(node).transitionDuration))).toBeLessThan(.001);

    await expect(about.getByRole('link', { name: 'More about me' })).toHaveAttribute('href', '/wiki');
    await expect(about.getByRole('heading', { name: 'My background' })).toBeVisible();
    await expect(about.getByRole('heading', { name: /^GitHub(?: List)?$/ })).toHaveCount(0);
    await expect(about.getByRole('heading', { name: /Experience|Education|Latest work/i })).toHaveCount(0);
    await expect(about.locator('[data-home-relationships]')).toHaveCount(0);
    if (await about.getByRole('img', { name: 'Portrait of Nikola' }).count()) {
        await expect(about.locator('[data-home-portrait-column] [data-home-invite]')).toHaveCount(1);
    }
    await about.scrollIntoViewIfNeeded();
    await expect(about.locator('[data-in-view]')).toHaveCount(0);
    const size = await about.evaluate(node => ({ width: node.scrollWidth, viewport: innerWidth, height: node.getBoundingClientRect().height, viewportHeight: innerHeight }));
    expect(size.width).toBeLessThanOrEqual(size.viewport + 1);
    expect(size.height).toBeGreaterThanOrEqual(size.viewportHeight - 2);
});
