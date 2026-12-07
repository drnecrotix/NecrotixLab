import { expect, type Locator, type Page } from '@playwright/test';

export async function assertMouseDragOnShelf(page: Page, track: Locator) {
    await expect(track).toHaveAttribute('data-shelf-loop', '');
    await track.scrollIntoViewIfNeeded();
    const box = await track.boundingBox();
    if (!box) throw new Error('Shelf is not visible');
    const x = box.x + box.width * .56;
    const y = box.y + box.height * .6;
    const distance = Math.min(230, box.width * .36);
    for (const direction of [-1, 1]) {
        const before = await track.evaluate(node => node.scrollLeft);
        await page.mouse.move(x, y);
        await page.mouse.down();
        await page.mouse.move(x + direction * distance, y, { steps: 10 });
        await expect(track).toHaveAttribute('data-shelf-drag', '');
        const moved = await track.evaluate(node => node.scrollLeft);
        expect((moved - before) * -direction).toBeGreaterThan(30);
        await page.mouse.up();
        await expect(track).not.toHaveAttribute('data-shelf-drag');
        await expect(page.getByRole('dialog')).toHaveCount(0);
    }
    await track.press('Home');
}
