'use client';

import { useEffect, useRef, useState } from 'react';
import { useTheme } from 'next-themes';
import { BookOpen, Eye, Minus, Plus, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { pwaReadingProgress } from '@/lib/pwa-reader-progress';
import { isPwaReaderPath, type PwaReaderTheme, type PwaSettings } from '@/lib/pwa-settings';

const THEMES: Array<{ id: PwaReaderTheme; label: string }> = [
    { id: 'system', label: 'Site theme' },
    { id: 'paper', label: 'Paper' },
    { id: 'sepia', label: 'Sepia' },
    { id: 'night', label: 'Night' },
];

const SIZES = [0.92, 1, 1.12, 1.26, 1.5, 1.78] as const;
const LOW_VISION_MIN_INDEX = 4;
const STORAGE_KEY = 'pwa-reader-preferences-v2';
const DOCK = 'max(var(--pwa-tabbar-offset, 0px), env(safe-area-inset-bottom, 0px)) + var(--podcast-dock-offset, 0px)';
const tapTarget = 'inline-flex min-h-11 items-center justify-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-45';

function isReaderTheme(value: unknown): value is PwaReaderTheme {
    return THEMES.some((item) => item.id === value);
}

export function PwaReaderMode({ settings, pathname, standalone }: { settings: PwaSettings; pathname: string; standalone: boolean }) {
    const routeAllowed = settings.readerModeEnabled && standalone && isPwaReaderPath(pathname);
    const [page, setPage] = useState<{ path: string; element: HTMLElement } | null>(null);
    const target = routeAllowed && page?.path === pathname ? page.element : null;
    const [open, setOpen] = useState(false);
    const [panel, setPanel] = useState(false);
    const [progress, setProgress] = useState(0);
    const [theme, setTheme] = useState<PwaReaderTheme>(settings.readerTheme === 'paper' ? 'system' : settings.readerTheme);
    const [sizeIndex, setSizeIndex] = useState(1);
    const [vision, setVision] = useState(false);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const closeRef = useRef<HTMLButtonElement>(null);
    const { resolvedTheme, forcedTheme } = useTheme();
    const readerTheme = theme === 'system' ? ((forcedTheme ?? resolvedTheme) === 'dark' ? 'night' : 'paper') : theme;
    const actualSize = vision ? Math.max(sizeIndex, LOW_VISION_MIN_INDEX) : sizeIndex;

    useEffect(() => {
        setOpen(false);
        setPanel(false);
        setProgress(0);
        setPage(null);
        if (!routeAllowed) return;
        const find = () => {
            const element = document.querySelector<HTMLElement>('[data-pwa-reader-page]');
            if (!element) return false;
            setPage({ path: pathname, element });
            return true;
        };
        if (find()) return;
        // A streamed route may render after the chrome. Restricted/not-found pages have no marker.
        const observer = new MutationObserver(() => { if (find()) observer.disconnect(); });
        observer.observe(document.body, { childList: true, subtree: true });
        return () => observer.disconnect();
    }, [routeAllowed, pathname]);

    useEffect(() => {
        try {
            const raw = window.localStorage.getItem(STORAGE_KEY);
            if (!raw) return;
            const parsed = JSON.parse(raw) as { theme?: PwaReaderTheme; size?: number; vision?: boolean };
            if (isReaderTheme(parsed.theme)) setTheme(parsed.theme);
            const next = SIZES.findIndex((item) => item === parsed.size);
            if (next >= 0) setSizeIndex(next);
            if (typeof parsed.vision === 'boolean') setVision(parsed.vision);
        } catch { /* Ignore stale or disabled storage. */ }
    }, []);

    useEffect(() => {
        if (!target || !open) return;
        const root = document.documentElement;
        root.dataset.pwaReader = readerTheme;
        if (vision) root.dataset.pwaVision = 'on';
        root.style.setProperty('--reader-scale', String(SIZES[actualSize]));
        try {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ theme, size: SIZES[sizeIndex], vision }));
        } catch { /* Storage is optional. */ }
        return () => {
            delete root.dataset.pwaReader;
            delete root.dataset.pwaVision;
            root.style.removeProperty('--reader-scale');
        };
    }, [actualSize, open, readerTheme, sizeIndex, target, theme, vision]);

    useEffect(() => {
        if (!target || !open) return;
        let frame = 0;
        const content = target.querySelector('[data-pwa-reader-content]') || target;
        const update = () => {
            if (frame) return;
            frame = requestAnimationFrame(() => {
                frame = 0;
                const bottom = buttonRef.current ? parseFloat(getComputedStyle(buttonRef.current).bottom) || 0 : 0;
                const visibleHeight = Math.max(1, (window.visualViewport?.height ?? innerHeight) - bottom);
                setProgress(pwaReadingProgress(target.getBoundingClientRect().top, content.getBoundingClientRect().bottom, visibleHeight));
            });
        };
        const observer = new ResizeObserver(update);
        observer.observe(target);
        if (content !== target) observer.observe(content);
        // Audio can be started or dismissed while this page is open.
        const dockObserver = new MutationObserver(update);
        dockObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['style'] });
        update();
        window.addEventListener('scroll', update, { passive: true });
        window.addEventListener('resize', update);
        window.visualViewport?.addEventListener('resize', update);
        return () => {
            cancelAnimationFrame(frame);
            observer.disconnect();
            dockObserver.disconnect();
            window.removeEventListener('scroll', update);
            window.removeEventListener('resize', update);
            window.visualViewport?.removeEventListener('resize', update);
        };
    }, [target, open]);

    const closePanel = () => {
        setPanel(false);
        buttonRef.current?.focus();
    };

    useEffect(() => {
        if (panel) closeRef.current?.focus();
    }, [panel]);

    if (!target) return null;

    return (
        <>
            {open ? (
                <div
                    role="progressbar"
                    aria-label="Reading progress"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={progress}
                    className="pwa-reader-progress pointer-events-none fixed inset-x-0 z-[141] h-[3px]"
                    style={{ top: 'env(safe-area-inset-top, 0px)' }}
                >
                    <div className="h-full bg-current" style={{ width: progress + '%' }} />
                </div>
            ) : null}
            <button
                ref={buttonRef}
                type="button"
                onClick={() => {
                    if (!open) {
                        setOpen(true);
                        setPanel(true);
                        return;
                    }
                    setPanel((value) => !value);
                }}
                className="pwa-reader-control fixed right-3 z-[142] inline-flex h-11 items-center gap-2 rounded-full border border-foreground/15 bg-background/95 px-3 text-xs font-semibold text-foreground shadow-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                style={{ bottom: 'calc(' + DOCK + ' + 0.7rem)' }}
                aria-expanded={panel}
                aria-controls={open && panel ? 'pwa-reader-options' : undefined}
                aria-label={open ? 'Reader options' : 'Open reader mode'}
            >
                <BookOpen className="size-4" aria-hidden="true" />
                <span>{open ? progress + '% read' : 'Read'}</span>
            </button>
            {open && panel ? (
                <div
                    id="pwa-reader-options"
                    role="dialog"
                    aria-label="Reader options"
                    onKeyDown={(event) => {
                        if (event.key === 'Escape') {
                            event.stopPropagation();
                            closePanel();
                        }
                    }}
                    className="pwa-reader-control fixed inset-x-3 z-[143] max-h-[45dvh] overflow-y-auto rounded-2xl border border-foreground/15 bg-background px-3 py-2 text-sm text-foreground shadow-2xl sm:left-auto sm:right-3 sm:w-[22rem]"
                    style={{ bottom: 'calc(' + DOCK + ' + 3.8rem)' }}
                >
                    <div className="flex items-center justify-between">
                        <span className="font-semibold">Reader options</span>
                        <button ref={closeRef} type="button" onClick={closePanel} className={cn(tapTarget, 'size-11')} aria-label="Close reader options"><X className="size-4" aria-hidden="true" /></button>
                    </div>
                    <div className="flex flex-wrap gap-1" role="group" aria-label="Reader theme">
                        {THEMES.map(({ id, label }) => (
                            <button key={id} type="button" onClick={() => setTheme(id)} aria-pressed={theme === id}
                                className={cn(tapTarget, 'border border-current/20 px-3 text-xs', theme === id && 'font-bold ring-1 ring-current')}>
                                {label}
                            </button>
                        ))}
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-1">
                        <div role="group" aria-label="Type size" className="inline-flex items-center gap-1">
                            <button type="button" disabled={actualSize <= (vision ? LOW_VISION_MIN_INDEX : 0)}
                                onClick={() => setSizeIndex(Math.max(0, actualSize - 1))}
                                className={cn(tapTarget, 'size-11')} aria-label="Smaller type"><Minus className="size-4" aria-hidden="true" /></button>
                            <span className="min-w-[2.4rem] text-center text-xs tabular-nums" aria-live="polite">{Math.round(SIZES[actualSize] * 100)}%</span>
                            <button type="button" disabled={actualSize >= SIZES.length - 1}
                                onClick={() => setSizeIndex(actualSize + 1)}
                                className={cn(tapTarget, 'size-11')} aria-label="Larger type"><Plus className="size-4" aria-hidden="true" /></button>
                        </div>
                        <button type="button" onClick={() => setVision((value) => !value)} aria-pressed={vision}
                            className={cn(tapTarget, 'gap-1.5 border border-current/20 px-2.5 text-xs', vision && 'font-bold ring-1 ring-current')}>
                            <Eye className="size-4" aria-hidden="true" /> Low vision
                        </button>
                        <button type="button" onClick={() => { setOpen(false); setProgress(0); closePanel(); }}
                            className={cn(tapTarget, 'ml-auto px-2 text-xs underline underline-offset-2')}>
                            Turn off
                        </button>
                    </div>
                </div>
            ) : null}
        </>
    );
}
