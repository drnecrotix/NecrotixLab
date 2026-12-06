'use client';

import Link from 'next/link';
import { X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import styles from './JournalShelf.module.css';
import { HomeDialog } from './HomeDialog';
import { shelfCopies, useShelfLoop } from './useShelfLoop';

export type JournalBook = { title: string; href: string; label: string; excerpt: string; verse?: boolean };

const copy = {
    bg: { collection: 'Подбрани откъси', read: 'Прочети още', open: 'Отвори', close: 'Затвори' },
    en: { collection: 'Selected excerpts', read: 'Read more', open: 'Open', close: 'Close' },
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

export function JournalShelf({ books, locale }: { books: JournalBook[]; locale: string }) {
    const loop = useShelfLoop(books.length);
    const [activeHref, setActiveHref] = useState('');
    const uid = useId();
    const t = locale === 'bg' ? copy.bg : copy.en;
    const active = books.findIndex(book => book.href === activeHref);
    const current = books[active];
    const source = current && <Link className={styles.source} href={current.href}>{t.read}</Link>;
    const dialog = useRef<HTMLDialogElement>(null);
    const trigger = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (current && !dialog.current?.open) dialog.current?.showModal();
    }, [current]);

    if (!books.length) return null;
    const patterns = coverPatterns(books);
    const bookShelf = <div className={styles.shelf} data-row="books">
        <div ref={loop.ref} className={styles.bookTrack} data-book-track role="group" aria-label={t.collection}
            tabIndex={books.length > 1 ? 0 : undefined} onKeyDown={loop.onKeyDown}>
            {shelfCopies(books).map(({ item: book, index, band }) => {
                const open = activeHref === book.href;
                return <button type="button" className={styles.book} key={book.href + ':' + band}
                    data-shelf-copy={band !== 0 || undefined} aria-hidden={band !== 0 || undefined} tabIndex={band !== 0 ? -1 : undefined}
                    data-volume={index + 1} data-pattern={patterns[index]} title={book.title} aria-haspopup="dialog" aria-controls={uid}
                    onClick={event => {
                        if (band !== 0) {
                            loop.openOriginal(index);
                            return;
                        }
                        trigger.current = event.currentTarget;
                        setActiveHref(book.href);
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
        <div className={styles.catalog}>{bookShelf}</div>
        <HomeDialog id={uid} dialogRef={dialog} labelId={uid + '-title'} onClose={() => {
            setActiveHref('');
            trigger.current?.focus({ preventScroll: true });
        }}>
            {current && <article className={styles.spread} data-journal-pages key={current.href}>
                <div className={styles.leaf}>
                    <header className={styles.pageHeader}>
                        <p className={styles.folio}>{current.label}</p>
                        <button type="button" aria-label={t.close} onClick={() => dialog.current?.close()}><X size={16} aria-hidden="true" /></button>
                    </header>
                    <h3 id={uid + '-title'}>{current.title}</h3>
                    {!current.excerpt && source}
                </div>
                {current.excerpt && <div className={styles.quotePage}>
                    <blockquote className={styles.quote} data-verse={current.verse === true} cite={current.href}>{current.excerpt}</blockquote>
                    {source}
                </div>}
                <span className={styles.pageNumber} aria-hidden="true">{volume(active)}</span>
            </article>}
        </HomeDialog>
    </div>;
}
