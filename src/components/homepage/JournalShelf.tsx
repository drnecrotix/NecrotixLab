'use client';

import Link from 'next/link';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, Minus } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import styles from './JournalShelf.module.css';
import { JournalPostcard, type JournalPhoto } from './JournalPostcard';

export type JournalBook = { title: string; href: string; label: string; excerpt: string; verse?: boolean };

const copy = {
    bg: { collection: 'Подбрани откъси', read: 'Към публикацията', open: 'Отвори', close: 'Затвори', photos: 'Фотокартички', previous: 'Предишни книги', next: 'Следващи книги' },
    en: { collection: 'Selected excerpts', read: 'Read the entry', open: 'Open', close: 'Close', photos: 'Photo postcards', previous: 'Previous books', next: 'Next books' },
};
const volume = (index: number) => String(index + 1).padStart(2, '0');

const coverMarks = ['✦', '◈', '✧', '◆', '◉', '❖', '✶'] as const;

function coverPatterns(books: JournalBook[]) {
    const used = new Set<number>();
    return books.map(book => {
        let hash = 2166136261;
        for (const char of book.href) hash = Math.imul(hash ^ (char.codePointAt(0) ?? 0), 16777619);
        let variant = (hash >>> 0) % coverMarks.length;
        while (used.size < coverMarks.length && used.has(variant)) variant = (variant + 1) % coverMarks.length;
        used.add(variant);
        return variant;
    });
}

export function JournalShelf({ books, postcards, locale }: { books: JournalBook[]; postcards: JournalPhoto[]; locale: string }) {
    const [activeHref, setActiveHref] = useState('');
    const uid = useId();
    const trackId = uid + '-shelf';
    const track = useRef<HTMLDivElement>(null);
    const [edges, setEdges] = useState({ previous: false, next: false });
    const t = locale === 'bg' ? copy.bg : copy.en;
    const active = books.findIndex(book => book.href === activeHref);
    const current = books[active];
    const pages = useRef<HTMLDivElement>(null);
    const reveal = useRef(false);
    const trigger = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (!activeHref || !reveal.current || !pages.current) return;
        reveal.current = false;
        const rect = pages.current.getBoundingClientRect();
        if (rect.top < 65 || rect.top > window.innerHeight - 190) {
            pages.current.scrollIntoView({
                block: 'start',
                behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
            });
        }
    }, [activeHref]);

    const syncTrack = (rail: HTMLDivElement) => {
        const previous = rail.scrollLeft > 2;
        const next = rail.scrollWidth - rail.clientWidth - rail.scrollLeft > 2;
        setEdges(current => current.previous === previous && current.next === next ? current : { previous, next });
    };

    useEffect(() => {
        const rail = track.current;
        if (!rail) return;
        const observer = new ResizeObserver(() => syncTrack(rail));
        observer.observe(rail);
        Array.from(rail.children).forEach(book => observer.observe(book));
        return () => observer.disconnect();
    }, [books.length]);

    const slide = (direction: -1 | 1) => {
        const rail = track.current;
        const first = rail?.firstElementChild;
        const second = rail?.children.item(1);
        if (!rail || !(first instanceof HTMLElement) || !(second instanceof HTMLElement)) return;
        rail.scrollBy({
            left: direction * (second.offsetLeft - first.offsetLeft),
            behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        });
    };

    if (!books.length) return null;
    const patterns = coverPatterns(books);
    const overflow = edges.previous || edges.next;
    const bookShelf = <div data-book-shelf>
        <div className={styles.shelf} data-row="books">
        <div className={styles.bookTrack} data-book-track id={trackId} ref={track} role="group" aria-label={t.collection}
            tabIndex={overflow ? 0 : undefined} onScroll={event => syncTrack(event.currentTarget)}
            onKeyDown={event => {
                if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
                    event.preventDefault();
                    slide(event.key === 'ArrowLeft' ? -1 : 1);
                }
            }}>
        {books.map((book, index) => {
            const open = activeHref === book.href;
            const Icon = open ? Minus : ArrowDown;
            return <button type="button" className={styles.book} key={book.href}
                data-volume={index + 1} data-pattern={patterns[index]} title={book.title} aria-expanded={open} aria-controls={uid}
                onClick={event => {
                    trigger.current = event.currentTarget;
                    reveal.current = !open && event.detail > 0;
                    setActiveHref(open ? '' : book.href);
                }}>
                <span className={styles.binding} aria-hidden="true" />
                <span className={styles.cover}>
                    <span className={styles.imprint}><span>{volume(index)}</span><span>{book.label}</span></span>
                    <span className={styles.stamp} aria-hidden="true"><span>{coverMarks[patterns[index]]}</span></span>
                    <span className={styles.title}>{book.title}</span>
                    <span className={styles.cue}><span aria-hidden="true"><span className={styles.imprintShort}>NL</span><span className={styles.imprintName}>NECROTIXLAB</span></span>
                        <Icon size={15} aria-hidden="true" /><span className="sr-only">{open ? t.close : t.open}</span>
                    </span>
                </span>
            </button>;
        })}
        </div></div>
        <div className={styles.shelfControls} hidden={!overflow}>
            <button type="button" aria-controls={trackId} aria-label={t.previous} aria-disabled={!edges.previous}
                onClick={() => { if (edges.previous) slide(-1); }}><ArrowLeft size={17} aria-hidden="true" /></button>
            <button type="button" aria-controls={trackId} aria-label={t.next} aria-disabled={!edges.next}
                onClick={() => { if (edges.next) slide(1); }}><ArrowRight size={17} aria-hidden="true" /></button>
        </div>
    </div>;

    return <div className={styles.library} data-journal-library>
        <div className={styles.catalog}>
            {bookShelf}
            {postcards.length > 0 && <div className={styles.shelf} data-row="postcards" role="group" aria-label={t.photos}>
                {postcards.map(photo => <JournalPostcard key={photo.href} photo={photo} locale={locale} />)}
            </div>}
        </div>
        <div id={uid} ref={pages} className={styles.pages} hidden={!current}
            aria-labelledby={current ? uid + '-title' : undefined} role={current ? 'region' : undefined}>
            {current && <article className={styles.spread} data-journal-pages key={current.href}>
                <div className={styles.leaf}>
                    <header className={styles.pageHeader}>
                        <p className={styles.folio}>{volume(active)} / {current.label}</p>
                        <button type="button" aria-label={t.close} onClick={() => {
                            setActiveHref('');
                            const previous = trigger.current;
                            const visible = previous?.getClientRects().length ? previous
                                : Array.from(previous?.parentElement?.querySelectorAll('button') ?? []).find(button => button.getClientRects().length);
                            visible?.focus();
                        }}><Minus size={16} aria-hidden="true" /></button>
                    </header>
                    <h3 id={uid + '-title'}>{current.title}</h3>
                    <Link href={current.href}>{t.read}<ArrowUpRight size={17} aria-hidden="true" /></Link>
                </div>
                {current.excerpt && <div className={styles.quotePage}>
                    <blockquote className={styles.quote} data-verse={current.verse === true} cite={current.href}>{current.excerpt}</blockquote>
                </div>}
            </article>}
        </div>
    </div>;
}
