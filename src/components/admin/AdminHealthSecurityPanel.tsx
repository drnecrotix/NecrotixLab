'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Activity, AlertTriangle, ArrowUpRight, CheckCircle2, Loader2, RefreshCw, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { CheckStatus, OperationalCheck } from '@/lib/site-health';

type Payload = { status: CheckStatus; securityStatus: CheckStatus; securityScore: number; health: OperationalCheck[]; security: OperationalCheck[]; checkedAt: string };

function tone(status: CheckStatus) {
    if (status === 'ok') return 'border-emerald-500/20 bg-emerald-500/[0.07] text-emerald-600 dark:text-emerald-300';
    if (status === 'warning') return 'border-amber-500/25 bg-amber-500/[0.07] text-amber-700 dark:text-amber-300';
    return 'border-red-500/25 bg-red-500/[0.07] text-red-700 dark:text-red-300';
}

function statusLabel(status: CheckStatus) {
    return status === 'ok' ? 'Healthy' : status === 'warning' ? 'Needs attention' : 'Problem';
}

function StatusIcon({ status }: { status: CheckStatus }) {
    return status === 'ok' ? <CheckCircle2 className="size-3.5 text-emerald-500" /> : <AlertTriangle className={cn('size-3.5', status === 'warning' ? 'text-amber-500' : 'text-red-500')} />;
}

const checkPriority: Record<CheckStatus, number> = { error: 0, warning: 1, ok: 2 };

function CompactPanel({ title, href, icon, status, checks, metric }: { title: string; href: string; icon: React.ReactNode; status: CheckStatus; checks: OperationalCheck[]; metric?: string }) {
    const problems = checks.filter((entry) => entry.status !== 'ok').length;
    const highlights = [...checks].sort((a, b) => checkPriority[a.status] - checkPriority[b.status]).slice(0, 3);
    return (
        <section aria-label={title} className="min-w-0 rounded-2xl border border-border bg-card p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex min-w-0 items-center gap-2 text-sm font-semibold"><span aria-hidden="true" className="shrink-0 text-muted-foreground">{icon}</span>{title}</h3>
                <span className={cn('rounded-full border px-2.5 py-1 text-[11px] font-semibold', tone(status))}>{statusLabel(status)}</span>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">{problems ? `${problems} of ${checks.length} checks need attention` : `${checks.length} check${checks.length === 1 ? '' : 's'} passed`}</p>
            <ul className="mt-3 divide-y divide-border rounded-xl border border-border bg-background/45 px-3">
                {highlights.map((check) => <li key={check.id} className="flex min-h-10 items-center justify-between gap-3 py-2 text-xs">
                    <span className="flex min-w-0 items-center gap-2"><span className="shrink-0" aria-hidden="true"><StatusIcon status={check.status} /></span><span className="min-w-0 [overflow-wrap:anywhere]">{check.label}</span></span>
                    <span className="shrink-0 text-right text-muted-foreground">{check.status === 'ok' ? 'Passed' : check.status === 'warning' ? 'Review' : 'Failed'}</span>
                </li>)}
            </ul>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3">
                {metric ? <span className="text-xs tabular-nums text-muted-foreground">{metric}</span> : null}
                <Link href={href} className="ml-auto inline-flex min-h-11 items-center gap-1.5 rounded-md text-xs font-semibold hover:text-violet-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-500 dark:hover:text-violet-300">Open {title} <ArrowUpRight aria-hidden="true" className="size-3" /></Link>
            </div>
        </section>
    );
}

export function AdminHealthSecurityPanel() {
    const [data, setData] = useState<Payload | null>(null);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(true);
    const refresh = useCallback(async () => {
        setLoading(true);
        try {
            const response = await fetch('/api/admin/site-health', { cache: 'no-store' });
            const value = await response.json() as Payload & { error?: string };
            if (!response.ok) throw new Error(value.error || `Health request failed (${response.status})`);
            setData(value); setError('');
        } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not load operational checks.'); }
        finally { setLoading(false); }
    }, []);
    useEffect(() => { void refresh(); }, [refresh]);

    return <div aria-busy={loading}>
        <div className="mb-2 flex items-center justify-between gap-3"><p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Operations</p><button type="button" onClick={() => void refresh()} disabled={loading} className="inline-flex min-h-11 items-center gap-1.5 rounded-md px-2 text-xs text-muted-foreground hover:text-foreground disabled:opacity-50"><RefreshCw className={cn('size-3', loading && 'animate-spin')} /> Refresh</button></div>
        {error ? <div role="alert" className="mb-3 rounded-xl border border-red-500/20 bg-red-500/5 p-3 text-xs text-red-600">{error}</div> : null}
        {!data && loading ? <div className="flex items-center justify-center gap-2 rounded-2xl border border-foreground/10 py-14 text-xs text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Running live checks…</div> : null}
        {data ? <div className="grid min-w-0 items-start gap-3 md:grid-cols-2 xl:grid-cols-1 min-[1700px]:grid-cols-2"><CompactPanel title="Site Health" href="/admin/site-health" icon={<Activity className="size-4" />} status={data.status} checks={data.health} /><CompactPanel title="Security" href="/admin/security" icon={<ShieldCheck className="size-4" />} status={data.securityStatus} checks={data.security} metric={`${data.securityScore}/100 protection score`} /></div> : null}
    </div>;
}
