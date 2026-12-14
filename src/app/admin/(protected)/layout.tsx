import './admin.css';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { auth, signOut } from '@/auth';
import { bookingAddonConfig } from '@addons/Booking/server';
import { prisma } from '@/lib/prisma';
import { AdminDesktopNavigation } from '@/components/admin/AdminDesktopNavigation';
import { AdminWorkspaceHeader } from '@/components/admin/AdminWorkspaceHeader';
import { AdminMobileNavigation, type AdminNavGroup, type AdminNavItem } from '@/components/admin/AdminMobileNavigation';

const dashboardItem = ['Dashboard', '/admin'] as const satisfies AdminNavItem;
const LEGACY_JOURNEY_TITLE = 'Experience page configuration';

const navGroups = [
    ['Content', [
        ['Homepage', '/admin/homepage'],
        ['Journey', '/admin/experience'],
        ['Career Dossier', '/admin/resume'],
        ['Wiki', '/admin/wiki'],
        ['Projects', '/admin/projects'],
        ['Blog', '/admin/blog'],
        ['Podcast', '/admin/podcast'],
        ['Comments', '/admin/comments'],
        ['Blog Taxonomies', '/admin/blog/taxonomies'],
        ['Gallery', '/admin/gallery'],
        ['Pages', '/admin/pages'],
        ['Media', '/admin/media'],
    ]],
    ['Commerce', [
        ['Digital Store', '/admin/store'],
        ['Orders', '/admin/store/orders'],
        ['Service Requests', '/admin/service-requests'],
        ['Appointments', '/admin/bookings'],
        ['Service Pricing', '/admin/service-pricing'],
        ['Service Monitoring', '/admin/service-monitoring'],
    ]],
    ['Appearance', [
        ['Navigation', '/admin/navigation'],
        ['Footer', '/admin/footer'],
        ['Watermark', '/admin/watermark'],
        ['PWA App', '/admin/pwa'],
    ]],
    ['Publishing & SEO', [
        ['Revisions', '/admin/revisions'],
        ['Site Mode', '/admin/site-mode'],
        ['SEO', '/admin/seo'],
        ['Redirects', '/admin/redirects'],
    ]],
    ['Tools', [
        ['Site Health', '/admin/site-health'],
        ['Security', '/admin/security'],
        ['AI Assistant', '/admin/assistant'],
        ['Audience & traffic', '/admin/experiments'],
        ['API & Tokens', '/admin/api-integrations'],
    ]],
    ['Administration', [
        ['Addons', '/admin/addons'],
        ['Users', '/admin/users'],
        ['Settings', '/admin/settings'],
    ]],
] as const satisfies readonly AdminNavGroup[];

async function signOutAction() {
    'use server';
    const cookieStore = await cookies();
    cookieStore.delete('portfolio-admin-bypass');
    await signOut({ redirectTo: '/admin/login' });
}

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
    const session = await auth();
    if (!session?.user) redirect('/admin/login');

    const [settings, journeyPage] = await Promise.all([
        prisma.siteSettings.findUnique({ where: { id: 'default' }, select: { siteName: true } }).catch(() => null),
        prisma.page.findUnique({ where: { slug: '__experience-config' }, select: { title: true } }).catch(() => null),
    ]);
    const siteName = settings?.siteName ?? 'NecrotixLab';
    const journeyPageName = journeyPage?.title && journeyPage.title !== LEGACY_JOURNEY_TITLE ? journeyPage.title : 'Journey';
    const canManageSensitiveTools = session.user.role === 'OWNER' || session.user.role === 'ADMIN';
    const booking = canManageSensitiveTools ? await bookingAddonConfig() : null;
    const bookingActive = Boolean(booking?.installed && booking.active);
    const visibleNavGroups: AdminNavGroup[] = navGroups.map(([groupLabel, items]) => [
        groupLabel,
        items
            .filter(([, href]) => href !== '/admin/bookings' || bookingActive)
            .filter(([label]) => label !== 'Comments' || canManageSensitiveTools)
            .filter(([label]) => label !== 'Podcast' || ['OWNER', 'ADMIN', 'EDITOR'].includes(session.user.role))
            .filter(([label]) => !['Site Health', 'Security', 'API & Tokens', 'Audience & traffic', 'Service Requests', 'Appointments', 'Service Pricing', 'Service Tools', 'Service Monitoring', 'Addons', 'Settings'].includes(label) || canManageSensitiveTools)
            .map(([label, href]) => [href === '/admin/experience' ? journeyPageName : label, href] as const),
    ] as const).filter(([, items]) => items.length > 0);

    return (
        <div data-lenis-prevent className="admin-shell min-h-screen bg-background text-foreground lg:grid lg:grid-cols-[232px_minmax(0,1fr)]">
            <a href="#admin-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-background focus:p-3">Skip to content</a>
            <AdminMobileNavigation siteName={siteName} role={session.user.role} dashboardItem={dashboardItem} navGroups={visibleNavGroups} signOutAction={signOutAction} />
            <AdminDesktopNavigation siteName={siteName} role={session.user.role} dashboardItem={dashboardItem} navGroups={visibleNavGroups} signOutAction={signOutAction} />

            <main id="admin-content" className="min-w-0 overflow-x-clip p-3 pb-8 sm:p-5 lg:p-7 xl:p-8 [&_button]:max-w-full [&_input]:max-w-full [&_select]:max-w-full [&_textarea]:max-w-full">
                <AdminWorkspaceHeader groups={visibleNavGroups} />
                {children}
            </main>
        </div>
    );
}
