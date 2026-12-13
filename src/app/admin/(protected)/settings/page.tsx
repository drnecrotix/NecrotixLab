import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { normalizeGeneralSiteSettings } from '@/lib/site-settings';
import { getManagedPageAccessSettings } from '@/lib/page-access';
import { GeneralSettingsWorkbench } from '@/components/admin/GeneralSettingsWorkbench';
import { normalizeSettingsSection } from '@/lib/admin-settings-sections';

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ section?: string }> }) {
    const session = await auth();
    if (!session?.user || !['OWNER', 'ADMIN'].includes(session.user.role)) redirect('/admin');
    const [raw, pageAccess, params] = await Promise.all([
        prisma.siteSettings.findUnique({ where: { id: 'default' } }),
        getManagedPageAccessSettings(),
        searchParams,
    ]);
    return <div className="mx-auto max-w-[1500px]"><GeneralSettingsWorkbench initialSettings={normalizeGeneralSiteSettings(raw)} initialAccess={pageAccess} initialSection={normalizeSettingsSection(params.section)} /></div>;
}
