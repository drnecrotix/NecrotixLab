'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowDown, ArrowUpRight, BookOpen, Image as PhotoIcon, Minus } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import styles from './JournalShelf.module.css';

export type JournalBook = { title: string; href: string; label: string; excerpt: string; verse?: boolean; photo?: { cover: string; src: string; alt: string } };

const copy = {
    bg: { collection: 'Подбрани откъси', read: 'Към публикацията', open: 'Отвори', close: 'Затвори', promptBooks: 'Избери книга', prompt: 'Избери книга или албум', albums: 'Фотоалбуми', about: 'За творбата', viewPhoto: 'Виж снимката' },
    en: { collection: 'Selected excerpts', read: 'Read the entry', open: 'Open', close: 'Close', promptBooks: 'Choose a book', prompt: 'Choose a book or album', albums: 'Photo albums', about: 'About this work', viewPhoto: 'View photograph' },
};
const volume = (index: number) => String(index + 1).padStart(2, '0');

export function JournalShelf({ books, albums, locale }: { books: JournalBook[]; albums: JournalBook[]; locale: string }) {
    const [activeHref, setActiveHref] = useState('');
    const uid = useId();
    const t = locale === 'bg' ? copy.bg : copy.en;
    const selection = [...books, ...albums];
    const active = selection.findIndex(book => book.href === activeHref);
    const current = selection[active];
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
    const shelf = (items: JournalBook[], offset: number) => <div className={styles.shelf} data-count={items.length}>
        {items.map((book, index) => {
            const open = activeHref === book.href;
            const Icon = open ? Minus : ArrowDown;
            return <button type="button" className={styles.book} key={book.href}
                data-volume={index + 1} data-album={Boolean(book.photo)} aria-expanded={open} aria-controls={uid}
                onClick={event => {
                    trigger.current = event.currentTarget;
                    reveal.current = !open && event.detail > 0;
                    setActiveHref(open ? '' : book.href);
                }}>
                <span className={styles.binding} aria-hidden="true" />
                <span className={styles.cover}>
                    <span className={styles.imprint}><span>{volume(index + offset)}</span><span>{book.label}</span></span>
                    {book.photo ? <span className={styles.mount}>
                        <Image className={styles.coverPhoto} src={book.photo.cover} alt="" width={240} height={180} unoptimized loading="lazy" />
                    </span> : <span className={styles.stamp} aria-hidden="true"><span>✦</span></span>}
                    <span className={styles.title}>{book.title}</span>
                    <span className={styles.cue}><span aria-hidden="true"><span className={styles.imprintShort}>NL</span><span className={styles.imprintName}>NECROTIXLAB</span></span>
                        <Icon size={15} aria-hidden="true" /><span className="sr-only">{open ? t.close : t.open}</span>
                    </span>
                </span>
            </button>;
        })}
    </div>;

    return <div className={styles.library} data-journal-library>
        <p className={styles.prompt}>{albums.length ? t.prompt : t.promptBooks}</p>
        <div className={styles.catalog} data-albums={albums.length > 0}>
            <div className={styles.collection}>
                <p className={styles.label}><BookOpen size={16} aria-hidden="true" />{t.collection}</p>
                {shelf(books, 0)}
            </div>
            {albums.length > 0 && <div className={styles.collection}>
                <p className={styles.label}><PhotoIcon size={16} aria-hidden="true" />{t.albums}</p>
                {shelf(albums, books.length)}
            </div>}
        </div>
        <div id={uid} ref={pages} className={styles.pages} hidden={!current}
            aria-labelledby={current ? uid + '-title' : undefined} role={current ? 'region' : undefined}>
            {current && <article className={styles.spread} data-journal-pages data-album={Boolean(current.photo)} key={current.href}>
                {current.photo && <figure className={styles.photoPage}>
                    <Image src={current.photo.src} alt={current.photo.alt} width={1100} height={900} unoptimized />
                </figure>}
                <div className={styles.leaf}>
                    <header className={styles.pageHeader}>
                        <p className={styles.folio}>{volume(active)} / {current.label}</p>
                        <button type="button" aria-label={t.close} onClick={() => {
                            setActiveHref('');
                            trigger.current?.focus();
                        }}><Minus size={16} aria-hidden="true" /></button>
                    </header>
                    <h3 id={uid + '-title'}>{current.title}</h3>
                    <Link href={current.href}>{current.photo ? t.viewPhoto : t.read}<ArrowUpRight size={17} aria-hidden="true" /></Link>
                </div>
                {current.excerpt && <div className={styles.quotePage}>
                    {current.photo && <p className={styles.folio}>{t.about}</p>}
                    <blockquote className={styles.quote} data-verse={current.verse === true} cite={current.href}>{current.excerpt}</blockquote>
                </div>}
            </article>}
        </div>
    </div>;
}
