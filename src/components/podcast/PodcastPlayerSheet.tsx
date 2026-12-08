'use client';

import { useRef, type RefObject } from 'react';
import Link from 'next/link';
import { ChevronDown, Pause, Play, RotateCcw, RotateCw, X } from 'lucide-react';
import styles from './podcast-player.module.css';

export function clockTime(seconds: number) {
    const total = Math.floor(Number.isFinite(seconds) ? Math.max(0, seconds) : 0);
    const minutes = Math.floor(total / 60) % 60;
    const secs = String(total % 60).padStart(2, '0');
    return total >= 3600 ? Math.floor(total / 3600) + ':' + String(minutes).padStart(2, '0') + ':' + secs : minutes + ':' + secs;
}

export function PodcastArtwork({ cover, large = false }: { cover?: string; large?: boolean }) {
    const shape = large ? styles.largeArt : styles.smallArt;
    return cover ? <img src={cover} alt="" className={shape} /> :
        <span aria-hidden="true" className={shape + ' ' + styles.eclipse} />;
}

type Props = {
    dialogRef: RefObject<HTMLDialogElement | null>;
    titleId: string;
    title: string;
    series: string;
    cover?: string;
    preview?: boolean;
    duration?: number;
    position?: number;
    playing?: boolean;
    notice?: string;
    description?: string;
    episodeHref?: string;
    onClose: () => void;
    onPlay: () => void;
    onSeek?: (position: number) => void;
    onSkip?: (offset: number) => void;
    onDismiss?: () => void;
};

export function PodcastPlayerSheet({
    dialogRef, titleId, title, series, cover, preview = false, duration = 0, position = 0, playing = false,
    notice = '', description, episodeHref, onClose, onPlay, onSeek, onSkip, onDismiss,
}: Props) {
    const info = useRef<HTMLHeadingElement>(null);

    function showInfo() {
        const heading = info.current;
        const sheet = dialogRef.current;
        if (!heading || !sheet) return;
        const offset = heading.getBoundingClientRect().top - sheet.getBoundingClientRect().top + sheet.scrollTop;
        sheet.scrollTo({ top: Math.max(0, offset - 62) });
        heading.focus({ preventScroll: true });
    }

    return <dialog ref={dialogRef} data-lenis-prevent data-above-dock={!preview ? 'true' : undefined}
        aria-labelledby={titleId} className={styles.sheet} onKeyDown={(event) => {
            if (event.key !== 'Escape') return;
            event.preventDefault();
            event.stopPropagation();
            onClose();
        }}>
        <div className={styles.sheetTop}>
            <p>{preview ? 'Player preview' : 'Now playing'}</p>
            <button type="button" aria-label="Close podcast player" onClick={onClose} className={styles.closeControl}><X aria-hidden="true" size={16} /></button>
        </div>
        <div className={styles.sheetBody}>
            <div className={styles.artColumn}><PodcastArtwork cover={cover} large /></div>
            <div className={styles.controlColumn}>
                <h2 id={titleId}>{title}</h2>
                <p className={styles.series}>{series}</p>
                <div className={styles.seek}>
                    <input type="range" min={0} max={duration || 1} step={0.1} value={position}
                        disabled={!duration || preview} onChange={(event) => onSeek?.(Number(event.target.value))}
                        aria-label="Playback position" aria-valuetext={clockTime(position) + ' of ' + clockTime(duration)} />
                    <div className={styles.times}><span>{clockTime(position)}</span><span>{preview ? '—:—' : clockTime(duration)}</span></div>
                </div>
                <div className={styles.transport}>
                    <button type="button" aria-label="Back 15 seconds" disabled={!duration || preview} onClick={() => onSkip?.(-15)} className={styles.iconControl}><RotateCcw aria-hidden="true" size={21} /></button>
                    <button type="button" aria-label={playing ? 'Pause episode' : 'Play episode'} onClick={onPlay} className={styles.playControl}>
                        {playing ? <Pause aria-hidden="true" size={27} fill="currentColor" /> : <Play aria-hidden="true" size={27} fill="currentColor" />}
                    </button>
                    <button type="button" aria-label="Forward 15 seconds" disabled={!duration || preview} onClick={() => onSkip?.(15)} className={styles.iconControl}><RotateCw aria-hidden="true" size={21} /></button>
                </div>
                <p role="status" aria-atomic="true" className={styles.notice}>{notice}</p>
            </div>
        </div>
        <button type="button" className={styles.infoCue} onClick={showInfo}>
            {preview ? 'About this preview' : 'Episode info'} <ChevronDown size={16} aria-hidden="true" />
        </button>
        <section className={styles.sheetInfo} aria-labelledby={titleId + '-info'}>
            <h3 ref={info} tabIndex={-1} id={titleId + '-info'}>{preview ? 'Before the first episode' : 'About this episode'}</h3>
            {preview ? <p>This is a preview of the player. Listening will be available when an episode is published.</p> :
                description && <p>{description}</p>}
            {!preview && <div className={styles.sheetLinks}>
                {episodeHref && <Link href={episodeHref} onClick={onClose}>Episode page</Link>}
                <Link href="/podcast#episodes" onClick={onClose}>Browse episodes</Link>
                {onDismiss && <button type="button" onClick={onDismiss}>Stop and hide</button>}
            </div>}
        </section>
    </dialog>;
}
