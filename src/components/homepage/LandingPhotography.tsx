'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useId, useRef, useState } from 'react';
import { HomeDialog, HomeDialogClose } from './HomeDialog';
import { StudioHeading } from './StudioHeading';
import type { JournalPhoto } from './JournalPostcard';
import styles from './LandingPhotography.module.css';

/**
 * Keep one row-major list in the DOM. Measure the actual image boxes, then let
 * grid lay them out on fine tracks, without moving items between DOM columns.
 */
export function LandingPhotography({ photos, locale, archiveHref }: {
    photos: JournalPhoto[];
    locale: string;
    archiveHref: string;
}) {
    const uid = useId();
    const gallery = useRef<HTMLUListElement>(null);
    const dialog = useRef<HTMLDialogElement>(null);
    const origin = useRef<HTMLButtonElement>(null);
    const [active, setActive] = useState<JournalPhoto | null>(null);
    const t = locale === 'bg'
        ? { title: 'Фотография', archive: 'Всички снимки', open: 'Отвори', close: 'Затвори', work: 'Към снимката' }
        : { title: 'Photography', archive: 'All photographs', open: 'Open', close: 'Close', work: 'View photograph' };

    useEffect(() => {
        const node = gallery.current;
        if (!node) return;
        const buttons = Array.from(node.querySelectorAll<HTMLButtonElement>('li > button'));
        const place = (button: HTMLButtonElement, height: number) => {
            if (height <= 0) return;
            button.parentElement?.style.setProperty('--photo-span', String(Math.ceil(height / 2)));
        };
        buttons.forEach(button => place(button, button.getBoundingClientRect().height));
        node.dataset.masonry = 'true';
        const resize = new ResizeObserver(entries => {
            for (const { target, borderBoxSize } of entries) {
                place(target as HTMLButtonElement, borderBoxSize[0]?.blockSize ?? target.getBoundingClientRect().height);
            }
        });
        buttons.forEach(button => resize.observe(button, { box: 'border-box' }));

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
            buttons.forEach(button => reveal?.observe(button));
        }
        return () => {
            resize.disconnect();
            reveal?.disconnect();
            delete node.dataset.masonry;
        };
    }, [photos.length]);

    useEffect(() => {
        if (active && dialog.current && !dialog.current.open) dialog.current.showModal();
    }, [active]);

    if (!photos.length) return null;

    return <div className={styles.gallery}>
        <header className={styles.header}>
            <StudioHeading id="home-photography-title" title={t.title} tone="journal" />
            <Link href={archiveHref}>{t.archive}</Link>
        </header>
        <ul ref={gallery} className={styles.tiles} data-home-photo-grid>
            {photos.map(photo => <li key={photo.href} className={styles.tile}>
                <button type="button" className={styles.trigger} aria-haspopup="dialog" aria-controls={uid}
                    aria-label={t.open + ': ' + photo.title} onClick={event => {
                        origin.current = event.currentTarget;
                        setActive(photo);
                    }}>
                    <span className={styles.print}>
                        <Image src={photo.src || photo.cover} alt={photo.alt} width={640} height={480} unoptimized loading="lazy"
                            sizes="(max-width: 720px) 48vw, 33vw" />
                        <span className={styles.label} aria-hidden="true">{photo.title}</span>
                    </span>
                </button>
            </li>)}
        </ul>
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
