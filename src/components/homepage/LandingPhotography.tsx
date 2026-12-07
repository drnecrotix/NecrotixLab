'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { JournalPhoto } from './JournalPostcard';
import styles from './LandingPhotography.module.css';

export type LandingPhoto = Pick<JournalPhoto, 'title' | 'href' | 'cover' | 'src' | 'alt'> & { category: string };
const batchSize = 7;
const categoryKey = (category: string) => category.trim().normalize('NFC').toLowerCase();

/**
 * Keep one row-major list in the DOM. Measure the actual image boxes, then let
 * grid lay them out on fine tracks, without moving items between DOM columns.
 */
export function LandingPhotography({ photos, locale, archiveHref, verse }: {
    photos: LandingPhoto[];
    locale: string;
    archiveHref: string;
    verse?: string;
}) {
    const uid = useId();
    const gallery = useRef<HTMLUListElement>(null);
    const verseRef = useRef<HTMLParagraphElement>(null);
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
        ? { title: 'Фотография', archive: 'Всички снимки', all: 'Всички категории', filters: 'Филтри за снимки', more: 'Още снимки', open: 'Отвори' }
        : { title: 'Photography', archive: 'All photographs', all: 'All categories', filters: 'Photography filters', more: 'Load more', open: 'Open' };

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
        const note = verseRef.current;
        let frame = 0;
        const fitVerse = () => {
            if (!note) return;
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(() => {
                const grid = node.getBoundingClientRect();
                // Only use empty space shared by the last two columns. Never repack photos.
                const right = links.map(link => link.getBoundingClientRect()).filter(box => box.left > grid.left + grid.width / 6);
                const start = right.reduce((bottom, box) => Math.max(bottom, box.bottom), grid.top);
                const inset = Math.min(24, Math.max(12, grid.width * .018));
                if (window.matchMedia('(min-width: 721px)').matches && right.length > 0 && start + inset + note.offsetHeight <= grid.bottom) {
                    note.style.setProperty('--verse-top', `${start - grid.top + inset}px`);
                    note.dataset.inMasonry = 'true';
                } else {
                    delete note.dataset.inMasonry;
                }
            });
        };
        const resize = new ResizeObserver(entries => {
            for (const { target, borderBoxSize } of entries) {
                if (target === node || target === note) continue;
                place(target as HTMLAnchorElement, borderBoxSize[0]?.blockSize ?? target.getBoundingClientRect().height);
            }
            fitVerse();
        });
        resize.observe(node);
        if (note) resize.observe(note);
        fitVerse();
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
            cancelAnimationFrame(frame);
            resize.disconnect();
            if (note) delete note.dataset.inMasonry;
            reveal?.disconnect();
            delete node.dataset.masonry;
        };
    }, [visible, verse]);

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
        <div className={styles.composition}>
        <ul id={uid + '-grid'} ref={gallery} className={styles.tiles} data-home-photo-grid>
            {visible.map(photo => <li key={photo.href} className={styles.tile}>
                <Link href={photo.href} prefetch={false} className={styles.trigger} aria-label={t.open + ': ' + photo.title}>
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
        {verse && <p ref={verseRef} className={styles.verse} data-photography-verse>{verse}</p>}
        </div>
        {visible.length < filtered.length && <button className={styles.more} type="button"
            onClick={() => setLimit(count => count + batchSize)}>{t.more}</button>}
    </div>;
}
