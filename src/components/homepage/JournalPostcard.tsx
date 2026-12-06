'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { HomeDialog } from './HomeDialog';
import styles from './JournalPostcard.module.css';

export type JournalPhoto = { title: string; href: string; excerpt: string; src: string; cover: string; alt: string };

const copy = {
    bg: { open: 'Отвори', about: 'За творбата', back: 'Обърни обратно', close: 'Затвори', view: 'Галерия', series: 'Фотографски архив', empty: 'Няма добавено описание.',
        hint: 'Докосни за описание. Увеличи с два пръста или с клавишите плюс и минус.' },
    en: { open: 'Open', about: 'About this work', back: 'Turn back', close: 'Close', view: 'Gallery', series: 'Photographic archive', empty: 'No description has been added.',
        hint: 'Tap for the description. Pinch or use the plus and minus keys to zoom.' },
};
const clampZoom = (value: number) => Math.min(3, Math.max(1, value));
type Point = { x: number; y: number };
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

export function JournalPostcard({ photo, locale, index, onPreviewSelect }: {
    photo: JournalPhoto; locale: string; index: number; onPreviewSelect?: () => void;
}) {
    const [opened, setOpened] = useState(false);
    const [back, setBack] = useState(false);
    const [turned, setTurned] = useState(false);
    const [zoom, setZoom] = useState(1);
    const [ratio, setRatio] = useState(4 / 3);
    const uid = useId();
    const dialog = useRef<HTMLDialogElement>(null);
    const trigger = useRef<HTMLButtonElement>(null);
    const front = useRef<HTMLButtonElement>(null);
    const reverse = useRef<HTMLButtonElement>(null);
    const moveFocus = useRef(false);
    const pointers = useRef(new Map<number, Point>());
    const pinch = useRef<{ distance: number; zoom: number } | null>(null);
    const pinched = useRef(false);
    const t = locale === 'bg' ? copy.bg : copy.en;
    const plate = String(index + 1).padStart(2, '0');
    // Keep each work's ink consistent as the gallery order changes.
    const ink = Array.from(photo.href).reduce((hash, char) =>
        (Math.imul(hash, 31) + (char.codePointAt(0) ?? 0)) >>> 0, 0) % 3;

    useLayoutEffect(() => {
        if (opened && !dialog.current?.open) dialog.current?.showModal();
    }, [opened]);
    useLayoutEffect(() => {
        if (!moveFocus.current) return;
        moveFocus.current = false;
        (back ? reverse : front).current?.focus({ preventScroll: true });
    }, [back]);

    useEffect(() => {
        const surface = front.current;
        if (!opened || !surface) return;
        const wheel = (event: WheelEvent) => {
            if (!event.ctrlKey) return;
            event.preventDefault();
            setZoom(value => clampZoom(value * Math.exp(-event.deltaY * .006)));
        };
        surface.addEventListener('wheel', wheel, { passive: false });
        return () => surface.removeEventListener('wheel', wheel);
    }, [opened]);

    const pointerDown = (event: PointerEvent<HTMLButtonElement>) => {
        if (pointers.current.size === 0) pinched.current = false;
        if (event.pointerType !== 'touch') return;
        pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
        event.currentTarget.setPointerCapture(event.pointerId);
        if (pointers.current.size === 2) {
            const [a, b] = Array.from(pointers.current.values());
            pinch.current = { distance: Math.max(distance(a, b), 1), zoom };
            pinched.current = true;
        }
    };
    const pointerMove = (event: PointerEvent<HTMLButtonElement>) => {
        if (!pointers.current.has(event.pointerId)) return;
        pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
        const [a, b] = Array.from(pointers.current.values());
        if (a && b && pinch.current) setZoom(clampZoom(pinch.current.zoom * distance(a, b) / pinch.current.distance));
    };
    const pointerEnd = (event: PointerEvent<HTMLButtonElement>) => {
        pointers.current.delete(event.pointerId);
        if (pointers.current.size < 2) pinch.current = null;
    };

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
        pointers.current.clear();
        pinch.current = null;
        pinched.current = false;
        moveFocus.current = false;
        trigger.current?.focus({ preventScroll: true });
    };
    const transform = { '--zoom': zoom } as CSSProperties;

    return <article className={styles.card} data-journal-postcard data-plate-ink={ink}
        data-shelf-copy={Boolean(onPreviewSelect) || undefined} aria-hidden={Boolean(onPreviewSelect) || undefined}>
        <button type="button" ref={trigger} className={styles.front} aria-label={t.open + ': ' + photo.title}
            aria-haspopup="dialog" aria-controls={onPreviewSelect ? undefined : uid} tabIndex={onPreviewSelect ? -1 : undefined}
            onClick={onPreviewSelect || (() => setOpened(true))}>
            <span className={styles.print}><span className={styles.mount}>
                <Image src={photo.cover} alt="" width={560} height={420} unoptimized loading="lazy" />
            </span></span>
            <span className={styles.caption}><span>{photo.title}</span><span className={styles.plate} aria-hidden="true">{plate}</span></span>
        </button>
        {!onPreviewSelect && <HomeDialog dialogRef={dialog} id={uid} labelId={uid + '-title'} onClose={close}>
            {opened && <div className={styles.viewer} data-photo-viewer>
                <header className={styles.viewerHeader}><h3 id={uid + '-title'}>{photo.title}</h3></header>
                <span id={uid + '-hint'} className="sr-only">{t.hint}</span>
                <div className={styles.scene} data-flipped={back} data-turned={turned}>
                    <div className={styles.inner}>
                        <button type="button" ref={front} className={styles.viewerFace} inert={back} aria-label={t.about}
                            aria-describedby={uid + '-hint'}
                            onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerEnd}
                            onPointerCancel={pointerEnd} onLostPointerCapture={pointerEnd}
                            onKeyDown={event => {
                                if (event.key === '+' || event.key === '=' || event.key === '-' || event.key === '0') {
                                    event.preventDefault();
                                    setZoom(value => clampZoom(event.key === '0' ? 1 : value + (event.key === '-' ? -.25 : .25)));
                                }
                            }}
                            onClick={event => {
                                if (!pinched.current || event.detail === 0) flip(true, event.detail === 0);
                            }}>
                            <span className={styles.zoomFrame} style={{ aspectRatio: ratio, '--photo-ratio': ratio } as CSSProperties}>
                                <Image src={photo.src} alt={photo.alt} width={1100} height={800} unoptimized style={transform}
                                    onLoad={event => {
                                        const image = event.currentTarget;
                                        if (image.naturalWidth && image.naturalHeight) setRatio(image.naturalWidth / image.naturalHeight);
                                    }} />
                            </span>
                            <span className={styles.impression} aria-hidden="true"><span>NecrotixLab</span><span className={styles.plate}>{plate}</span></span>
                        </button>
                        <div className={styles.back} inert={!back}>
                            <header className={styles.printHeader}>
                                <div><p className={styles.series}>{t.series}</p><p className={styles.head}>{t.about}</p></div>
                                <span className={styles.reversePlate} aria-hidden="true">{plate}</span>
                            </header>
                            <blockquote id={uid + '-description'} cite={photo.href}>{photo.excerpt || t.empty}</blockquote>
                            <button ref={reverse} type="button" className={styles.turnBack}
                                aria-label={t.back} aria-describedby={uid + '-description'}
                                onClick={event => flip(false, event.detail === 0)} />
                            <div className={styles.postscript}><Link href={photo.href}>{t.view}</Link></div>
                        </div>
                    </div>
                </div>
                <button className={styles.quietClose} type="button" onClick={() => dialog.current?.close()}>{t.close}</button>
            </div>}
        </HomeDialog>}
    </article>;
}
