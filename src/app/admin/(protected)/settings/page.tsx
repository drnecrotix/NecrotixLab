import { prisma } from '@/lib/prisma';
import { normalizeGeneralSiteSettings } from '@/lib/site-settings';
import { getManagedPageAccessSettings } from '@/lib/page-access';
import { GeneralSettingsWorkbench } from '@/components/admin/GeneralSettingsWorkbench';
import { normalizeSettingsSection } from '@/lib/admin-settings-sections';
import { StatusToast } from '@/components/admin/StatusToast';

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ saved?: string; pageAccessSaved?: string; error?: string; section?: string }> }) {
    const [raw, pageAccess, params] = await Promise.all([
        prisma.siteSettings.findUnique({ where: { id: 'default' } }),
        getManagedPageAccessSettings(),
        searchParams,
    ]);
    const section = normalizeSettingsSection(params.section ?? (params.pageAccessSaved ? 'access' : undefined));
    const settings = normalizeGeneralSiteSettings(raw);
    const savedMessage = params.pageAccessSaved
        ? 'Page access settings saved and public routes refreshed.'
        : params.saved
            ? 'Settings saved and public cache refreshed.'
            : undefined;

    return (
        <div className="mx-auto max-w-[1500px]">
            <StatusToast type={params.error ? 'error' : savedMessage ? 'success' : undefined} message={params.error || savedMessage} />
            <GeneralSettingsWorkbench key={section} initialSettings={settings} initialAccess={pageAccess} initialSection={section} />
        </div>
    );
}
