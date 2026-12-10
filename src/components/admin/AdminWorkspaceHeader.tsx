'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { ArrowUpRight, Activity, Settings2, ShieldCheck } from 'lucide-react';
import type { AdminNavGroup } from './AdminMobileNavigation';

export function AdminWorkspaceHeader({ groups }: { groups: readonly AdminNavGroup[] }) {
    const path = usePathname();
    const group = groups.find(([, items]) => items.some(([, href]) => path === href || path.startsWith(`${href}/`)));
    const page = group?.[1].filter(([, href]) => path === href || path.startsWith(`${href}/`)).sort((a,b) => b[1].length - a[1].length)[0]?.[0] || 'Dashboard';
    useEffect(() => {
        const apply = () => {
            try {
                const shell = document.querySelector<HTMLElement>('.admin-shell');
                if (shell) shell.dataset.density = localStorage.getItem('necrotix-admin-density') === 'compact' ? 'compact' : 'comfortable';
            } catch { /* Private browsing still uses the default density. */ }
        };
        apply(); window.addEventListener('necrotix-admin-preferences', apply);
        return () => window.removeEventListener('necrotix-admin-preferences', apply);
    }, []);
    const allowed = new Set(groups.flatMap(([, items]) => items.map(([, href]) => href)));
    return (
        <div className="mx-auto mb-4 flex max-w-[1500px] flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-border pb-3 sm:mb-6">
            <nav aria-label="Breadcrumb" className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                <Link href="/admin" className="font-semibold text-foreground">Dashboard</Link>
                {group ? <><span aria-hidden="true">/</span><span className="hidden sm:inline">{group[0]}</span><span className="hidden sm:inline" aria-hidden="true">/</span><span aria-current="page" className="break-words text-foreground">{page}</span></> : null}
            </nav>
            <nav aria-label="Workspace shortcuts" className="flex flex-wrap items-center gap-1.5">
                {allowed.has('/admin/settings') ? <Link href="/admin/settings" aria-current={path === '/admin/settings' ? 'page' : undefined} className="admin-quick-link"><Settings2 className="size-3.5" aria-hidden="true" />Settings</Link> : null}
                {allowed.has('/admin/site-health') ? <Link href="/admin/site-health" className="admin-quick-link admin-quick-link-desktop"><Activity className="size-3.5" aria-hidden="true" />Health</Link> : null}
                {allowed.has('/admin/security') ? <Link href="/admin/security" className="admin-quick-link admin-quick-link-desktop"><ShieldCheck className="size-3.5" aria-hidden="true" />Security</Link> : null}
                <Link href="/" target="_blank" rel="noreferrer" className="admin-quick-link">View site<ArrowUpRight className="size-3.5" aria-hidden="true" /></Link>
            </nav>
        </div>
    );
}
