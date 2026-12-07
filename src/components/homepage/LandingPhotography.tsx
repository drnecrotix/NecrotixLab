'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { HomeDialog, HomeDialogClose } from './HomeDialog';
import type { JournalPhoto } from './JournalPostcard';
import styles from './LandingPhotography.module.css';

export type LandingPhoto = JournalPhoto & { category: string };
const batchSize = 7;
const compactViewport = '(max-width: 1023px)';
const isCompact = () => window.matchMedia(compactViewport).matches;
const isCompactOnServer = () => false;
function watchCompactViewport(onChange: () => void) {
    const query = window.matchMedia(compactViewport);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
}

const categoryKey = (category: string) => category.trim().normalize('NFC').toLowerCase();

/**
 * Keep one row-major list in the DOM. Measure the actual image boxes, then let
 * grid lay them out on fine tracks, without moving items between DOM columns.
 */
export function LandingPhotography({ photos, locale, archiveHref }: {
    photos: LandingPhoto[];
    locale: string;
    archiveHref: string;
}) {
    const uid = useId();
    const gallery = useRef<HTMLUListElement>(null);
    const dialog = useRef<HTMLDialogElement>(null);
    const origin = useRef<HTMLAnchorElement>(null);
    const compact = useSyncExternalStore(watchCompactViewport, isCompact, isCompactOnServer);
    const [active, setActive] = useState<LandingPhoto | null>(null);
    const [selected, setSelected] = useState('');
    const [limit, setLimit] = useState(batchSize);
    const categories = useMemo(() => {
        const labels = new Map<string, string>();
        photos.forEach(photo => {
            const key = categoryKey(photo.category);
            if (key && !labels.has(key)) labels.set(key, photo.category.trim());
        });
        return [...labels.entries()].sort((a, b) => a[1].localeCompare(b[1], locale));
    }, [photos, locale]);
    const filter = categories.some(([key]) => key === selected) ? selected : '';
    const filterLabel = categories.find(([key]) => key === filter)?.[1];
    const filtered = useMemo(() => filter ? photos.filter(photo => categoryKey(photo.category) === filter) : photos, [filter, photos]);
    const visible = useMemo(() => filtered.slice(0, limit), [filtered, limit]);
    const t = locale === 'bg'
        ? { title: 'Фотография', archive: 'Всички снимки', all: 'Всички категории', filters: 'Филтри за снимки', more: 'Още снимки', open: 'Отвори', close: 'Затвори', work: 'Към снимката' }
        : { title: 'Photography', archive: 'All photographs', all: 'All categories', filters: 'Photography filters', more: 'Load more', open: 'Open', close: 'Close', work: 'View photograph' };

    useEffect(() => {
        const node = gallery.current;
        if (!node || typeof ResizeObserver === 'undefined') return;
        const links = Array.from(node.querySelectorAll<HTMLAnchorElement>('li > a'));
        const place = (link: HTMLAnchorElement, height: number) => {
            if (height <= 0) return;
            link.parentElement?.style.setProperty('--photo-span', String(Math.ceil(height / 2)));
        };
        links.forEach(link => place(link, link.getBoundingClientRect().height));
        node.dataset.masonry = 'true';
        const resize = new ResizeObserver(entries => {
            for (const { target, borderBoxSize } of entries) {
                place(target as HTMLAnchorElement, borderBoxSize[0]?.blockSize ?? target.getBoundingClientRect().height);
            }
        });
        links.forEach(link => resize.observe(link, { box: 'border-box' }));

        const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
        let reveal: IntersectionObserver | undefined;
        if (motion.matches && typeof IntersectionObserver !== 'undefined') {
            reveal = new IntersectionObserver(entries => {
                for (const { isIntersecting, target } of entries) {
                    if (!isIntersecting) continue;
                    target.setAttribute('data-photo-seen', 'true');
                    reveal?.unobserve(target);
                }
            }, { threshold: .12 });
            links.forEach(link => reveal?.observe(link));
        }
        return () => {
            resize.disconnect();
            reveal?.disconnect();
            delete node.dataset.masonry;
        };
    }, [visible]);

    useEffect(() => {
        const panel = dialog.current;
        if (!panel) return;
        if (!compact && panel.open) panel.close();
        if (compact && active && !panel.open) panel.showModal();
    }, [active, compact]);

    if (!photos.length) return null;

    return <div className={styles.gallery}>
        <header className={styles.header}>
            <h2 id="home-photography-title" data-photo-title>{t.title}</h2>
            <Link href={archiveHref}>{t.archive}</Link>
        </header>
        <div className={styles.filters} role="group" aria-label={t.filters}>
            {[['', t.all], ...categories].map(([key, label]) => <button key={key} type="button"
                aria-pressed={filter === key} aria-controls={uid + '-grid'} onClick={() => {
                    setSelected(key);
                    setLimit(batchSize);
                }}>{label}</button>)}
        </div>
        <p className="sr-only" aria-live="polite">{visible.length} / {filtered.length}</p>
        <ul id={uid + '-grid'} ref={gallery} className={styles.tiles} data-home-photo-grid>
            {visible.map(photo => <li key={photo.href} className={styles.tile}>
                <Link href={photo.href} prefetch={false} className={styles.trigger}
                    aria-haspopup={compact ? 'dialog' : undefined} aria-controls={compact ? uid : undefined}
                    aria-label={t.open + ': ' + photo.title} onClick={event => {
                        if (!isCompact() || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                        event.preventDefault();
                        origin.current = event.currentTarget;
                        setActive(photo);
                    }}>
                    <span className={styles.print}>
                        <Image src={photo.src || photo.cover} alt={photo.alt} width={640} height={480} unoptimized loading="lazy"
                            sizes="(max-width: 720px) 48vw, (max-width: 1368px) 32vw, 424px" />
                        <span className={styles.details} aria-hidden="true">
                            <strong>{photo.title}</strong>
                            {(filterLabel || photo.category) && <span>{filterLabel || photo.category}</span>}
                        </span>
                        <span className={styles.openIcon} aria-hidden="true"><ArrowUpRight size={17} /></span>
                    </span>
                </Link>
            </li>)}
        </ul>
        {visible.length < filtered.length && <button className={styles.more} type="button"
            onClick={() => setLimit(count => count + batchSize)}>{t.more}</button>}
        <HomeDialog id={uid} dialogRef={dialog} labelId={uid + '-title'} variant="postcard" onClose={() => {
            setActive(null);
            origin.current?.focus({ preventScroll: true });
        }}>
            {active && <div className={styles.viewer} data-photo-viewer aria-describedby={active.excerpt ? uid + '-description' : undefined}>
                <HomeDialogClose label={t.close} className={styles.close} onClick={() => dialog.current?.close()} />
                <figure className={styles.figure}>
                    <Image src={active.src || active.cover} alt={active.alt} width={1280} height={960} unoptimized
                        loading="eager" sizes="(max-width: 820px) 91vw, 48rem" />
                    <figcaption className={styles.caption}>
                        <h3 id={uid + '-title'}>{active.title}</h3>
                        {active.excerpt && <p id={uid + '-description'}>{active.excerpt}</p>}
                        <Link href={active.href}>{t.work}</Link>
                    </figcaption>
                </figure>
            </div>}
        </HomeDialog>
    </div>;
}
