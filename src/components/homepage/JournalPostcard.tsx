'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useId, useLayoutEffect, useRef, useState } from 'react';
import styles from './JournalPostcard.module.css';

export type JournalPhoto = { title: string; href: string; excerpt: string; src: string };

const copy = {
    bg: { flip: 'Обърни', return: 'Обърни обратно', about: 'За творбата', view: 'Галерия' },
    en: { flip: 'Turn over', return: 'Turn back', about: 'About this work', view: 'Gallery' },
};

export function JournalPostcard({ photo, locale }: { photo: JournalPhoto; locale: string }) {
    const [back, setBack] = useState(false);
    const [turned, setTurned] = useState(false);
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
        setTurned(true);
    };

    return <article className={styles.card} data-journal-postcard data-flipped={back} data-turned={turned}>
        <div className={styles.inner}>
            <button type="button" ref={front} className={styles.front} inert={back}
                aria-label={t.flip + ': ' + photo.title} aria-controls={backId} aria-expanded={back} onClick={event => flip(true, event.detail === 0)}>
                <span className={styles.print}><span className={styles.mount}>
                    <Image src={photo.src} alt="" width={560} height={420} unoptimized loading="lazy" />
                </span></span>
                <span className={styles.caption}>{photo.title}</span>
            </button>
            <div className={styles.back} id={backId} inert={!back} onKeyDown={event => {
                if (event.key === 'Escape') { event.preventDefault(); flip(false, true); }
            }}>
                <p className={styles.head}>{t.about}</p>
                <blockquote id={backId + '-text'} cite={photo.href}>{photo.excerpt}</blockquote>
                <button ref={returnButton} type="button" className={styles.turnBack}
                    aria-label={t.return + ': ' + photo.title} aria-describedby={backId + '-text'}
                    onClick={event => flip(false, event.detail === 0)} />
                <div className={styles.postscript}><Link href={photo.href}>{t.view}</Link></div>
            </div>
        </div>
    </article>;
}
