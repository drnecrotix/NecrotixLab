export function pwaReadingProgress(pageTop: number, contentBottom: number, viewportHeight: number) {
    // Treat the end as read when it is visible above the player's reserved space.
    const distance = Math.max(0, contentBottom - pageTop - viewportHeight);
    if (pageTop >= 0) return 0;
    if (distance === 0) return 100;
    return Math.min(100, Math.round((-pageTop / distance) * 100));
}
