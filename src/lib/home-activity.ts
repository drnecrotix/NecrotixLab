export type HomeActivityEntry = { title: string; href: string; date: string; category?: string };

export function selectRecentHomeEntries<T extends { id: string; createdAt: Date; publishedAt: Date | null }>(rows: T[], limit: number): T[] {
    return [...new Map(rows.map(row => [row.id, row])).values()]
        .sort((a, b) => (b.publishedAt ?? b.createdAt).getTime() - (a.publishedAt ?? a.createdAt).getTime()).slice(0, limit);
}
