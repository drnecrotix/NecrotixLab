'use client';

import Image from 'next/image';
import Link from 'next/link';
import { type CSSProperties, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { galleryImageUrl, homepageGallerySrcSet } from '@/lib/gallery-image';
import { ArrowUpRight } from 'lucide-react';
import type { JournalPhoto } from './JournalPostcard';
import styles from './LandingPhotography.module.css';

export type LandingPhoto = Pick<JournalPhoto, 'title' | 'href' | 'cover' | 'src' | 'alt'> & { category: string };
const photoSizes = '(max-width: 720px) 48vw, (max-width: 1368px) 32vw, 424px';
const mobileBatchSize = 7;
const desktopBatchSize = 10;
const desktopGrid = '(min-width: 721px)';
function subscribeDesktopGrid(onChange: () => void) {
    const media = window.matchMedia(desktopGrid);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
}
const isDesktopGrid = () => window.matchMedia(desktopGrid).matches;
const isServerDesktopGrid = () => false;
const categoryKey = (category: string) => category.trim().normalize('NFC').toLowerCase();

/**
 * Keep one row-major list in the DOM. Measure the actual image boxes, then let
 * grid lay them out on fine tracks, without moving items between DOM columns.
 */
function PhotographyImage({ photo }: { photo: LandingPhoto }) {
    const source = photo.src || photo.cover;
    const srcSet = homepageGallerySrcSet(source);
    if (!srcSet) return <Image src={source} alt={photo.alt} width={640} height={480} unoptimized loading="lazy"
        sizes={photoSizes} />;
    // The protected endpoint already resizes, encodes and watermarks each candidate.
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={galleryImageUrl(source, 640)} srcSet={srcSet} sizes={photoSizes}
        alt={photo.alt} width={640} height={480} loading="lazy" decoding="async" />;
}

export function LandingPhotography({ photos, locale, archiveHref }: {
    photos: LandingPhoto[];
    locale: string;
    archiveHref: string;
}) {
    const uid = useId();
    const gallery = useRef<HTMLUListElement>(null);
    const [selected, setSelected] = useState('');
    const [hasFiltered, setHasFiltered] = useState(false);
    const desktop = useSyncExternalStore(subscribeDesktopGrid, isDesktopGrid, isServerDesktopGrid);
    const batchSize = desktop ? desktopBatchSize : mobileBatchSize;
    const [batches, setBatches] = useState(1);
    const limit = batches * batchSize;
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

    if (!photos.length) return null;

    return <div className={styles.gallery}>
        <header className={styles.header}>
            <h2 id="home-photography-title" data-photo-title>{t.title}</h2>
            <Link href={archiveHref}>{t.archive}</Link>
        </header>
        <div className={styles.filters} role="group" aria-label={t.filters}>
            {[['', t.all], ...categories].map(([key, label]) => <button key={key} type="button"
                aria-pressed={filter === key} aria-controls={uid + '-grid'} onClick={() => {
                    if (key !== filter) setHasFiltered(true);
                    setSelected(key);
                    setBatches(1);
                }}>{label}</button>)}
        </div>
        <p className="sr-only" aria-live="polite">{visible.length} / {filtered.length}</p>
        <ul key={filter} id={uid + '-grid'} ref={gallery} className={styles.tiles} data-home-photo-grid
            data-photo-filter-motion={hasFiltered || undefined}>
            {visible.map((photo, index) => <li key={photo.href} className={styles.tile}
                style={{ '--photo-filter-delay': `${Math.min(index, 4) * 28}ms` } as CSSProperties}>
                <Link href={photo.href} prefetch={false} className={styles.trigger} aria-label={t.open + ': ' + photo.title}>
                    <span className={styles.print}>
                        <PhotographyImage photo={photo} />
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
            onClick={() => setBatches(count => count + 1)}>{t.more}</button>}
    </div>;
}
