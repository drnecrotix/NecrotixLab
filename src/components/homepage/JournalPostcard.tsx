'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, RotateCw } from 'lucide-react';
import { useId, useLayoutEffect, useRef, useState } from 'react';
import styles from './JournalPostcard.module.css';

export type JournalPhoto = { title: string; href: string; excerpt: string; src: string };

const copy = {
    bg: { flip: 'Обърни', return: 'Отпред', about: 'За творбата', view: 'Към снимката' },
    en: { flip: 'Turn over', return: 'Front', about: 'About this work', view: 'View photograph' },
};

export function JournalPostcard({ photo, locale }: { photo: JournalPhoto; locale: string }) {
    const [back, setBack] = useState(false);
    const backId = useId();
    const front = useRef<HTMLButtonElement>(null);
    const returnButton = useRef<HTMLButtonElement>(null);
    const moved = useRef(false);
    const t = locale === 'bg' ? copy.bg : copy.en;

    useLayoutEffect(() => {
        if (moved.current) (back ? returnButton : front).current?.focus({ preventScroll: true });
    }, [back]);

    const flip = (showBack: boolean, keepKeyboardFocus: boolean) => {
        moved.current = keepKeyboardFocus;
        setBack(showBack);
    };

    return <article className={styles.card} data-journal-postcard data-flipped={back}>
        <div className={styles.inner}>
            <button type="button" ref={front} className={styles.front} inert={back}
                aria-label={t.flip + ': ' + photo.title} aria-controls={backId} aria-expanded={back} onClick={event => flip(true, event.detail === 0)}>
                <span className={styles.print}>
                    <Image src={photo.src} alt="" width={560} height={420} unoptimized loading="lazy" />
                </span>
                <span className={styles.caption}>
                    <span>{photo.title}</span><span className={styles.turned}><RotateCw size={14} aria-hidden="true" />{t.flip}</span>
                </span>
            </button>
            <div className={styles.back} id={backId} inert={!back} onKeyDown={event => {
                if (event.key === 'Escape') { event.preventDefault(); flip(false, true); }
            }}>
                <div className={styles.head}><span>{t.about}</span><button ref={returnButton} type="button"
                    aria-label={t.return + ': ' + photo.title} onClick={event => flip(false, event.detail === 0)}><RotateCw size={15} aria-hidden="true" /></button></div>
                <blockquote cite={photo.href}>{photo.excerpt}</blockquote>
                <Link href={photo.href}>{t.view}<ArrowUpRight size={14} aria-hidden="true" /></Link>
            </div>
        </div>
    </article>;
}
