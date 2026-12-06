'use client';

import Link from 'next/link';
import { ArrowUpRight, Minus } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import styles from './JournalShelf.module.css';
import { JournalPostcard, type JournalPhoto } from './JournalPostcard';

export type JournalBook = { title: string; href: string; label: string; excerpt: string; verse?: boolean };

const copy = {
    bg: { collection: 'Подбрани откъси', read: 'Към публикацията', open: 'Отвори', close: 'Затвори', photos: 'Фотокартички' },
    en: { collection: 'Selected excerpts', read: 'Read the entry', open: 'Open', close: 'Close', photos: 'Photo postcards' },
};
const volume = (index: number) => String(index + 1).padStart(2, '0');

const patternCount = 7;

function coverPatterns(books: JournalBook[]) {
    const used = new Set<number>();
    return books.map(book => {
        let hash = 2166136261;
        for (const char of book.href) hash = Math.imul(hash ^ (char.codePointAt(0) ?? 0), 16777619);
        let variant = (hash >>> 0) % patternCount;
        while (used.size < patternCount && used.has(variant)) variant = (variant + 1) % patternCount;
        used.add(variant);
        return variant;
    });
}

export function JournalShelf({ books, postcards, locale }: { books: JournalBook[]; postcards: JournalPhoto[]; locale: string }) {
    const [activeHref, setActiveHref] = useState('');
    const uid = useId();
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

    if (!books.length) return null;
    const patterns = coverPatterns(books);
    const bookShelf = <div className={styles.shelf} data-row="books">
        <div className={styles.bookTrack} data-book-track role="group" aria-label={t.collection}
            tabIndex={books.length > 1 ? 0 : undefined}>
            {books.map((book, index) => {
                const open = activeHref === book.href;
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
                        <span className={styles.title}>{book.title}</span>
                        <span className={styles.cue}>
                            <span aria-hidden="true"><span className={styles.imprintShort}>NL</span><span className={styles.imprintName}>NECROTIXLAB</span></span>
                            <span className="sr-only">{open ? t.close : t.open}</span>
                        </span>
                    </span>
                </button>;
            })}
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
