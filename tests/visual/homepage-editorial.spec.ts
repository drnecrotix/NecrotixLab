import { expect, test } from '@playwright/test';

for (const theme of ['light', 'dark']) {
    test(`signature homepage is a full-screen slide with the original profile in ${theme}`, async ({ page }) => {
        await page.addInitScript((value) => localStorage.setItem('portfolio-theme', value), theme);
        await page.goto('/', { waitUntil: 'domcontentloaded' });

        await expect(page.locator('html')).toHaveClass(new RegExp(`(?:^|\\s)${theme}(?:\\s|$)`));
        const hero = page.locator('#home-hero');
        await expect(hero.getByRole('heading', { level: 1 })).toHaveCount(1);
        await expect(hero.locator('[data-hero-line]')).toHaveCount(3);
        await expect(hero.locator('a[href="/contact"], a[href="#home-projects"], nav')).toHaveCount(0);
        const scroll = hero.locator('[data-hero-scroll]');
        await expect(scroll).toHaveAttribute('href', '#home-content');
        await expect(scroll).toBeInViewport();
        const slideBounds = await hero.boundingBox();
        const cueBounds = await scroll.boundingBox();
        const viewport = page.viewportSize();
        if (!slideBounds || !cueBounds || !viewport) throw new Error('Hero or scroll cue is not visible');
        expect(slideBounds.height).toBeGreaterThanOrEqual(viewport.height - 1);
        expect(Math.abs(cueBounds.x + cueBounds.width / 2 - viewport.width / 2)).toBeLessThan(2);
        expect(cueBounds.y + cueBounds.height / 2).toBeGreaterThan(viewport.height * .8);
        await expect(page.locator('#home-content')).not.toBeInViewport();
        await scroll.press('Enter');
        await expect(page).toHaveURL(/#home-content$/);
        await expect(page.locator('#home-content')).toBeInViewport();
        await page.goto('/', { waitUntil: 'domcontentloaded' });
        await expect(page.getByText('Loading', { exact: true })).toHaveCount(0);

        if ((page.viewportSize()?.width || 0) < 1024) {
            const profile = hero.locator('[data-home-bio]');
            const panel = hero.locator('#hero-profile-drawer');
            await expect(panel).toBeHidden();
            await expect(profile.locator('span')).toHaveCSS('writing-mode', 'vertical-rl');
            const tabBounds = await profile.boundingBox();
            expect(tabBounds?.x).toBeLessThan(1);
            expect(tabBounds?.width).toBeGreaterThanOrEqual(44);
            const strip = await profile.locator('span').boundingBox();
            expect(strip?.width).toBeLessThan(32);
            expect(strip?.height).toBeGreaterThanOrEqual(144);
            await profile.tap();
            await expect(panel.getByRole('heading', { level: 2 })).toBeVisible();
            const card = hero.locator('[data-compact-profile]');
            await expect(card).toHaveCSS('--profile-paper', theme === 'dark' ? '#151515' : '#fafafa');
            await expect(card).toHaveCSS('background-image', /feTurbulence/);
            await expect(card.locator('img')).toHaveAttribute('decoding', 'async');
            await expect(card.locator('img')).toHaveAttribute('loading', 'lazy');
            await expect(card.locator('img')).toHaveAttribute('data-avatar-ready', '');
            await expect(panel.locator('a[href="/wiki"]')).toHaveCount(0);
            await expect.poll(async () => panel.evaluate(element => {
                const bounds = element.getBoundingClientRect();
                return Math.abs(bounds.left) < 2 && bounds.right < window.innerWidth - 20
                    && bounds.height < window.innerHeight * .8 && element.scrollHeight <= element.clientHeight + 1;
            })).toBe(true);
            await page.keyboard.press('Escape');
            await expect(panel).toBeHidden();
            await expect(profile).toBeFocused();
            await profile.tap();
            await expect(panel).toBeVisible();
            await page.mouse.click((page.viewportSize()?.width ?? 390) - 6, 40);
            await expect(panel).toBeHidden();
            await profile.tap();
            await expect(panel).toBeVisible();
            await panel.evaluate(target => {
                const swipe = (x: number, y: number) => {
                    const touch = new Touch({ identifier: 1, target, clientX: 115, clientY: 75 });
                    const end = new Touch({ identifier: 1, target, clientX: x, clientY: y });
                    target.dispatchEvent(new TouchEvent('touchstart', { touches: [touch], bubbles: true }));
                    target.dispatchEvent(new TouchEvent('touchend', { changedTouches: [end], bubbles: true }));
                };
                swipe(110, 150);
                if (!(target as HTMLDialogElement).open) throw new Error('Vertical scrolling closed the profile');
                swipe(40, 78);
            });
            await expect(panel).toBeHidden();
            await expect(profile).toBeFocused();
        } else {
            const profile = hero.locator('[data-desktop-profile]');
            await profile.press('Enter');
            await expect(profile).toHaveAttribute('aria-expanded', 'true');
            const card = hero.locator('[data-compact-profile]');
            await expect(card).toHaveCSS('--profile-paper', theme === 'dark' ? '#151515' : '#fafafa');
            await expect(card).toHaveCSS('background-image', /feTurbulence/);
            await expect(card.locator('img')).toHaveAttribute('decoding', 'async');
            await expect(card.locator('img')).toHaveAttribute('loading', 'lazy');
            await expect(card.locator('img')).toHaveAttribute('data-avatar-ready', '');
            await expect(hero.locator('a[href="/wiki"]')).toHaveCount(0);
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

test('About follows the opening slide and Technical Practice closes the homepage', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const hero = page.locator('#home-hero');
    const studio = page.locator('#home-content');
    await expect(studio).not.toBeInViewport();
    await expect(studio.locator(':scope > section').first()).toHaveAttribute('id', 'home-about');
    const directory = studio.locator(':scope > section').last();
    await expect(directory).toHaveAttribute('aria-labelledby', 'home-lab-title');
    await directory.scrollIntoViewIfNeeded();
    await expect(directory.locator('a[href="/services"]')).toBeVisible();
    await expect(directory.locator('a[href="/wiki"]')).toBeVisible();
    await expect(directory.locator('a[href="/services"]')).toBeEnabled();
    await expect(directory.locator('[data-practice-stage] [data-practice-robot]')).toBeVisible();
    await expect(directory.locator('[data-practice-stage] + ul [data-route]')).toHaveCount(4);
    await expect(directory.locator('a svg')).toHaveCount(0);
    await expect(hero.locator('a[href="/wiki"]')).toHaveCount(0);
});

test('the workshop rover wakes on request without moving in reduced-motion mode', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.addInitScript(() => sessionStorage.setItem('portfolioLoaded', 'true'));
    await page.goto('/', { waitUntil: 'load' });
    const stage = page.locator('[data-practice-stage]');
    await expect(stage).toHaveAttribute('data-awake', 'false');
    const wake = stage.getByRole('button', { name: /Wake NL/ });
    // The control is in the server HTML before the reduced-motion page has
    // finished hydrating. Retry the real keyboard input if it was not handled.
    await expect(async () => {
        if (await stage.getAttribute('data-awake') !== 'true') await wake.press('Enter');
        await expect(stage).toHaveAttribute('data-awake', 'true', { timeout: 1_000 });
    }).toPass({ timeout: 15_000 });
    await expect(stage.locator('[data-robot-arm]')).toHaveCSS('animation-name', 'none');
});
