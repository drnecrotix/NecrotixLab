'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useId, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { HomeDialog } from './HomeDialog';
import styles from './JournalPostcard.module.css';

export type JournalPhoto = { title: string; href: string; excerpt: string; src: string; cover: string; alt: string };

const copy = {
    bg: { open: 'Отвори', about: 'За творбата', back: 'Обърни обратно', close: 'Затвори', view: 'Галерия',
        enlarge: 'Увеличи', shrink: 'Намали', rotate: 'Завърти снимката', tools: 'Настройки на снимката', empty: 'Няма добавено описание.' },
    en: { open: 'Open', about: 'About this work', back: 'Turn back', close: 'Close', view: 'Gallery',
        enlarge: 'Zoom in', shrink: 'Zoom out', rotate: 'Rotate image', tools: 'Image controls', empty: 'No description has been added.' },
};

export function JournalPostcard({ photo, locale }: { photo: JournalPhoto; locale: string }) {
    const [opened, setOpened] = useState(false);
    const [back, setBack] = useState(false);
    const [turned, setTurned] = useState(false);
    const [zoom, setZoom] = useState(1);
    const [rotation, setRotation] = useState(0);
    const uid = useId();
    const dialog = useRef<HTMLDialogElement>(null);
    const trigger = useRef<HTMLButtonElement>(null);
    const front = useRef<HTMLButtonElement>(null);
    const reverse = useRef<HTMLButtonElement>(null);
    const moveFocus = useRef(false);
    const t = locale === 'bg' ? copy.bg : copy.en;

    useLayoutEffect(() => {
        if (opened && !dialog.current?.open) dialog.current?.showModal();
    }, [opened]);
    useLayoutEffect(() => {
        if (!moveFocus.current) return;
        moveFocus.current = false;
        (back ? reverse : front).current?.focus({ preventScroll: true });
    }, [back]);

    const flip = (showBack: boolean, keepKeyboardFocus: boolean) => {
        moveFocus.current = keepKeyboardFocus;
        setBack(showBack);
        setTurned(true);
    };
    const close = () => {
        setOpened(false);
        setBack(false);
        setTurned(false);
        setZoom(1);
        setRotation(0);
        moveFocus.current = false;
        trigger.current?.focus({ preventScroll: true });
    };
    const transform = { '--zoom': zoom, '--rotate': rotation + 'deg' } as CSSProperties;

    return <article className={styles.card} data-journal-postcard>
        <button type="button" ref={trigger} className={styles.front} aria-label={t.open + ': ' + photo.title}
            aria-haspopup="dialog" aria-controls={uid} onClick={() => setOpened(true)}>
            <span className={styles.print}><span className={styles.mount}>
                <Image src={photo.cover} alt="" width={560} height={420} unoptimized loading="lazy" />
            </span></span>
            <span className={styles.caption}>{photo.title}</span>
        </button>
        <HomeDialog dialogRef={dialog} id={uid} labelId={uid + '-title'} onClose={close}>
            {opened && <div className={styles.viewer} data-photo-viewer>
                <header className={styles.viewerHeader}>
                    <h3 id={uid + '-title'}>{photo.title}</h3>
                    <button type="button" onClick={() => dialog.current?.close()}>{t.close}</button>
                </header>
                <div className={styles.toolbar} role="group" aria-label={t.tools}>
                    <button type="button" aria-label={t.shrink} disabled={back || zoom <= 1} onClick={() => setZoom(value => value - .5)}>−</button>
                    <output>{Math.round(zoom * 100)}%</output>
                    <button type="button" aria-label={t.enlarge} disabled={back || zoom >= 3} onClick={() => setZoom(value => value + .5)}>+</button>
                    <button type="button" disabled={back} onClick={() => setRotation(value => value + 90)}>{t.rotate}</button>
                </div>
                <div className={styles.scene} data-flipped={back} data-turned={turned}>
                    <div className={styles.inner}>
                        <button type="button" ref={front} className={styles.viewerFace} inert={back} aria-label={t.about}
                            onClick={event => flip(true, event.detail === 0)}>
                            <span className={styles.zoomFrame} data-sideways={rotation % 180 !== 0}>
                                <Image src={photo.src} alt={photo.alt} width={1100} height={800} unoptimized style={transform} />
                            </span>
                        </button>
                        <div className={styles.back} inert={!back}>
                            <p className={styles.head}>{t.about}</p>
                            <blockquote id={uid + '-description'} cite={photo.href}>{photo.excerpt || t.empty}</blockquote>
                            <button ref={reverse} type="button" className={styles.turnBack}
                                aria-label={t.back} aria-describedby={uid + '-description'}
                                onClick={event => flip(false, event.detail === 0)} />
                            <div className={styles.postscript}><Link href={photo.href}>{t.view}</Link></div>
                        </div>
                    </div>
                </div>
                {!back && <button className={styles.aboutButton} type="button" onClick={event => flip(true, event.detail === 0)}>{t.about}</button>}
            </div>}
        </HomeDialog>
    </article>;
}
