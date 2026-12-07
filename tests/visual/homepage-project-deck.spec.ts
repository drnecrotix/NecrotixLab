import { expect, test } from '@playwright/test';
import { PrismaClient } from '@prisma/client';

test('illustrated project rail follows horizontal movement and keeps the selected link in sync', async ({ page }, testInfo) => {
    test.skip(!process.env.DATABASE_URL, 'This test needs the isolated visual-test database');
    const prisma = new PrismaClient();
    const prefix = 'visual-home-deck-' + testInfo.workerIndex + '-';
    const rows = [
        { slug: prefix + 'one', title: 'Visual deck: completed', description: 'First project summary', status: 'COMPLETED' as const },
        { slug: prefix + 'two', title: 'Visual deck: ongoing', description: 'Second project summary', status: 'ONGOING' as const },
    ];
    try {
        await prisma.project.createMany({ data: rows.map((row, i) => ({
            ...row, sortOrder: -100 + i, publishedAt: new Date('2026-01-01'), content: { image: '/grid.svg' },
        })), skipDuplicates: true });
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.addInitScript(() => sessionStorage.setItem('portfolioLoaded', 'true'));
        await page.goto('/', { waitUntil: 'domcontentloaded' });

        const content = page.locator('#home-content');
        await expect(content.locator(':scope > section').first()).toHaveAttribute('aria-labelledby', 'home-lab-title');
        await expect(content.getByText('From the studio', { exact: true })).toHaveCount(0);
        await expect(content.locator('a[href="#home-projects"], a[href="#home-journal"]')).toHaveCount(0);
        await expect(content.locator('#home-projects').getByRole('heading', { name: 'Projects', exact: true })).toBeVisible();

        const rail = page.locator('[data-project-track]');
        const deck = page.locator('[data-project-deck]');
        const current = rail.locator('[data-current=true]');
        const originals = rail.locator(':scope > div:not([data-loop-copy])');
        const target = originals.filter({ hasText: rows[1].title });
        await expect(target).toHaveCount(1);

        // SSR already shows the first title. Wait for ProjectDeck's first
        // client layout pass before issuing a scroll so hydration cannot reset it.
        await expect(target).toHaveAttribute('style', /--tilt:/, { timeout: 15_000 });
        await rail.scrollIntoViewIfNeeded();
        await expect(current.getByRole('link', { name: 'View project: ' + rows[0].title })).toHaveAttribute('href', '/projects/' + rows[0].slug);
        const visibleSummary = deck.locator('[data-project-summary]:visible');
        await expect(visibleSummary).toHaveText(rows[0].description);
        await expect(deck.getByRole('button')).toHaveCount(0);
        await expect(originals.locator('a')).toHaveCount(2);
        await expect(rail.getByRole('link')).toHaveCount(1);
        await expect(rail.locator('[data-loop-copy] [data-project-console]')).toHaveCount(4);
        const geometry = await current.evaluate(slide => {
            const frame = slide.querySelector('[data-project-console]')!.getBoundingClientRect();
            const rail = slide.parentElement!.getBoundingClientRect();
            return {
                slideWidth: slide.getBoundingClientRect().width,
                railWidth: rail.width,
                rootFontSize: Number.parseFloat(getComputedStyle(document.documentElement).fontSize),
                railLeft: rail.left,
                railRight: rail.right,
                viewport: document.documentElement.clientWidth,
                frameLeft: frame.left,
                frameRight: frame.right,
            };
        });
        expect(Math.abs(geometry.railLeft)).toBeLessThan(2);
        expect(Math.abs(geometry.railRight - geometry.viewport)).toBeLessThan(2);
        expect(geometry.frameLeft).toBeGreaterThan(geometry.railLeft);
        expect(geometry.frameRight).toBeLessThan(geometry.railRight);
        const viewportWidth = page.viewportSize()?.width ?? 0;
        if (viewportWidth < 768) {
            expect(geometry.slideWidth / geometry.railWidth).toBeCloseTo(.88, 2);
        } else {
            // The desktop viewport is wide enough that the 50rem cap applies.
            expect(geometry.slideWidth).toBeLessThanOrEqual(50 * geometry.rootFontSize + 1);
            expect(geometry.slideWidth).toBeGreaterThan(geometry.railWidth * .42);
            expect(geometry.slideWidth).toBeLessThan(geometry.railWidth * .60);
        }
        const peeks = await rail.evaluate(node => {
            const active = node.querySelector('[data-current=true]');
            const bounds = node.getBoundingClientRect();
            const visible = (sibling: Element | null | undefined) => {
                if (!sibling) return 0;
                const frame = sibling.getBoundingClientRect();
                return Math.max(0, Math.min(bounds.right, frame.right) - Math.max(bounds.left, frame.left));
            };
            return [visible(active?.previousElementSibling), visible(active?.nextElementSibling)];
        });
        expect(peeks[0]).toBeGreaterThan(viewportWidth < 768 ? 12 : 20);
        expect(Math.abs(peeks[0] - peeks[1])).toBeLessThan(3);
        await target.evaluate(slide => {
            const rail = slide.parentElement;
            if (!(slide instanceof HTMLElement) || !rail) throw new Error('Project slide has no scroll track');
            rail.scrollTo({ left: slide.offsetLeft + (slide.offsetWidth - rail.clientWidth) / 2, behavior: 'instant' });
        });
        await expect(current.getByRole('link', { name: 'View project: ' + rows[1].title })).toHaveAttribute('href', '/projects/' + rows[1].slug);
        await expect(current.locator('figure > figcaption [data-project-name]')).toHaveText(rows[1].title);
        await expect(current.locator('figure > figcaption [data-project-status]')).toHaveText('In progress');
        await expect(current.locator('figure > figcaption')).toBeVisible();
        await expect(visibleSummary).toHaveText(rows[1].description);
        await expect(current.getByRole('link')).toHaveAccessibleDescription(rows[1].description);
        await rail.press('Home');
        await expect(current.getByRole('link', { name: 'View project: ' + rows[0].title })).toHaveAttribute('href', '/projects/' + rows[0].slug);

        // Previous at the first wraps to the last, and next at the last
        // wraps to the first, settling on the matching original each time.
        await rail.press('ArrowLeft');
        await expect(originals.filter({ hasText: rows[1].title })).toHaveAttribute('data-current', 'true');
        await expect(current.getByRole('link', { name: 'View project: ' + rows[1].title })).toBeVisible();
        await rail.press('ArrowRight');
        await expect(originals.filter({ hasText: rows[0].title })).toHaveAttribute('data-current', 'true');
        await expect(current.getByRole('link', { name: 'View project: ' + rows[0].title })).toBeVisible();
        if (viewportWidth >= 768) {
            // A height-only resize must still center the current frame when the height cap kicks in.
            await page.setViewportSize({ width: viewportWidth, height: 650 });
            await expect.poll(() => current.evaluate(slide => {
                const frame = slide.getBoundingClientRect();
                const viewport = slide.parentElement!.getBoundingClientRect();
                return Math.abs((frame.left + frame.right - viewport.left - viewport.right) / 2);
            })).toBeLessThan(2);
            const short = await current.evaluate(slide => slide.getBoundingClientRect().width);
            expect(short).toBeLessThanOrEqual(650 * .84 + 1);
            expect(short).toBeLessThan(geometry.slideWidth - 80);
            await expect(current.getByRole('link', { name: 'View project: ' + rows[0].title })).toBeVisible();
        }
        await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
    } finally {
        await prisma.project.deleteMany({ where: { slug: { in: rows.map(row => row.slug) } } });
        await prisma.$disconnect();
    }
});
