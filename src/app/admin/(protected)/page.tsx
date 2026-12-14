import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import Link from 'next/link';
import { ArrowUpRight, FileText, FolderKanban, Image, Layers, PencilLine } from 'lucide-react';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { AdminHealthSecurityPanel } from '@/components/admin/AdminHealthSecurityPanel';
import { PortfolioUpdater, type PortfolioUpdateStatus } from '@/components/admin/PortfolioUpdater';
import { PurgeCacheButton } from '@/components/admin/PurgeCacheButton';
import { TrafficAnalyticsPanel } from '@/components/admin/TrafficAnalyticsPanel';
import { BookingRequestsPanel } from '@/components/admin/BookingRequestsPanel';
import { bookingAddonConfig } from '@addons/Booking/server';
import { installedPortfolioVersion } from '@/lib/installed-version';

export const dynamic = 'force-dynamic';

function readUpdateStatus(): PortfolioUpdateStatus | null {
    try {
        const file = join(process.cwd(), 'tmp', 'update-status.json');
        return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) as PortfolioUpdateStatus : null;
    } catch { return null; }
}

export default async function AdminDashboardPage() {
    const session = await auth();
    const canManageAddons = session?.user?.role === 'OWNER' || session?.user?.role === 'ADMIN';
    const booking = canManageAddons ? await bookingAddonConfig() : null;
    const bookingActive = Boolean(booking?.installed && booking.active);
    let projects: number | null = null;
    let posts: number | null = null;
    let pages: number | null = null;
    let media: number | null = null;
    let drafts: number | null = null;
    let settings: { siteName: string } | null = null;
    let siteMode: { mode: string } | null = null;
    let databaseHealthy = false;

    try {
        const result = await prisma.$transaction([
            prisma.project.count(),
            prisma.post.count(),
            prisma.page.count(),
            prisma.mediaAsset.count(),
            prisma.post.count({ where: { status: 'DRAFT' } }),
            prisma.siteSettings.findUnique({ where: { id: 'default' }, select: { siteName: true } }),
            prisma.siteModeSettings.findUnique({ where: { id: 'default' }, select: { mode: true } }),
        ]);

        [projects, posts, pages, media, drafts, settings, siteMode] = result;
        databaseHealthy = true;
    } catch {
        // Keep the control center renderable when the database is unavailable so
        // the health panel can report the failure instead of claiming success.
    }

    const contentStats = [
        ['Projects', projects, '/admin/projects', FolderKanban],
        ['Posts', posts, '/admin/blog', FileText],
        ['Pages', pages, '/admin/pages', Layers],
        ['Media', media, '/admin/media', Image],
        ['Draft posts', drafts, '/admin/blog', PencilLine],
    ] as const;

    const updateStatus = readUpdateStatus();
    const currentVersion = installedPortfolioVersion();
    const siteModeLabel = siteMode?.mode ?? (databaseHealthy ? 'NORMAL' : 'UNKNOWN');

    return (
        <div className="admin-dashboard mx-auto max-w-[1500px] space-y-5">
            <header className="admin-dashboard-enter flex flex-col gap-4 rounded-2xl border border-border bg-gradient-to-br from-violet-500/[0.09] via-card to-card p-4 sm:flex-row sm:items-end sm:justify-between sm:p-6">
                <div>
                    <p className="text-xs font-semibold tracking-wide text-violet-800 dark:text-violet-200">NecrotixLab / Control center</p>
                    <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">Dashboard</h1>
                    <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">Content, traffic, system health and updates in one workspace.</p>
                </div>
                <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    <span className="rounded-full border border-border px-3 py-1.5 text-xs font-medium">{settings?.siteName ?? 'NecrotixLab'}</span>
                    <span className="rounded-full border border-cyan-500/25 bg-cyan-500/[0.07] px-3 py-1.5 text-xs font-semibold text-cyan-700 dark:text-cyan-300">{siteModeLabel}</span>
                    <span className="rounded-full border border-border px-3 py-1.5 font-mono text-xs text-muted-foreground">v{currentVersion}</span>
                </div>
            </header>

            <section aria-label="Content overview" className="admin-dashboard-enter grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-5 sm:gap-3">
                {contentStats.map(([label, value, href, Icon], index) => (
                    <Link key={label} href={href} className="group min-w-0 rounded-xl border border-border bg-card p-3 transition-colors hover:border-violet-500/45 hover:bg-violet-500/[0.05] sm:p-4" style={{ animationDelay: `${index * 45}ms` }}>
                        <span className="flex items-center justify-between gap-2 text-sm font-medium text-muted-foreground"><span>{label}</span><Icon className="size-4 shrink-0 text-violet-700 dark:text-violet-300" aria-hidden="true" /></span>
                        <span className="mt-2 flex items-center justify-between gap-2 text-2xl font-semibold tabular-nums">{value ?? '—'} <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-violet-600" /></span>
                    </Link>
                ))}
            </section>
            {!databaseHealthy && <p className="rounded-xl border border-amber-500/30 p-3 text-xs text-amber-700 dark:text-amber-300">Content totals are unavailable because the database query failed.</p>}

            <nav aria-label="Quick actions" className="admin-dashboard-enter flex flex-wrap gap-2">
                {[['Blog posts', '/admin/blog'], ['Projects', '/admin/projects'], ['Media library', '/admin/media'], ...(canManageAddons ? [['Site settings', '/admin/settings'], ['Addons', '/admin/addons'], ...(bookingActive ? [['Reservations', '/admin/bookings']] : []), ['Site health', '/admin/site-health']] : [])].map(([label, href]) => (
                    <Link key={href} href={href} className="rounded-xl border border-border inline-flex min-h-11 items-center bg-card px-3 py-2 text-sm font-medium transition-colors hover:border-cyan-500/50 hover:text-cyan-700 dark:hover:text-cyan-300">{label}</Link>
                ))}
            </nav>

            <BookingRequestsPanel role={session?.user?.role} />

            <section className="admin-dashboard-enter grid items-start gap-4 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]" aria-label="Operations">
                <div className="min-w-0">
                    <PortfolioUpdater currentVersion={currentVersion} initialStatus={updateStatus} />
                </div>

                <div className="min-w-0 space-y-4">
                    {canManageAddons ? <AdminHealthSecurityPanel /> : null}
                    <div className="rounded-2xl border border-border bg-card p-5">
                        <h2 className="text-sm font-semibold">Maintenance</h2>
                        <p className="mt-1 text-xs text-muted-foreground">Clear cached content after a configuration change.</p>
                        <div className="mt-4"><PurgeCacheButton /></div>
                    </div>
                </div>
            </section>

            <section className="admin-dashboard-enter" aria-label="Traffic">
                <TrafficAnalyticsPanel
                    locationLimit={4}
                    refreshIntervalMs={30000}
                    title="Traffic overview"
                    description="See visitors online right now, the pages they are viewing, total visits for the selected period and which countries those visits came from."
                />
            </section>
        </div>
    );
}
