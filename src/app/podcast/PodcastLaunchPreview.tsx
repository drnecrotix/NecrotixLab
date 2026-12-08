'use client';

import { useEffect, useRef, useState } from 'react';
import { Headphones, Play } from 'lucide-react';
import { openPodcastSheet, PodcastPlayerSheet } from '@/components/podcast/PodcastPlayerSheet';
import styles from './podcast.module.css';

const NOTICE = 'No audio has been uploaded yet. Check back for the first episode.';

export function PodcastLaunchPreview({ title, cover }: { title: string; cover?: string }) {
    const [notice, setNotice] = useState<'inline' | 'sheet' | null>(null);
    const timer = useRef<number | null>(null);
    const dialog = useRef<HTMLDialogElement>(null);

    useEffect(() => () => {
        if (timer.current !== null) window.clearTimeout(timer.current);
    }, []);

    function showUnavailableMessage(target: 'inline' | 'sheet') {
        if (timer.current !== null) window.clearTimeout(timer.current);
        setNotice(target);
        timer.current = window.setTimeout(() => {
            setNotice(null);
            timer.current = null;
        }, 5000);
    }

    return <>
        <div className={styles.previewTimeline} aria-hidden="true">
            <span>0:00</span><span className={styles.previewTrack} /><span>—:—</span>
        </div>
        <div className={styles.previewActions}>
            <button type="button" className={styles.episodePlay} onClick={() => showUnavailableMessage('inline')}>
                <Play size={14} fill="currentColor" aria-hidden="true" /> Play
            </button>
            <button type="button" className={styles.previewOpen} aria-haspopup="dialog" onClick={() => openPodcastSheet(dialog.current)}>
                <Headphones size={16} aria-hidden="true" /> View player
            </button>
        </div>
        <p role="status" aria-atomic="true" className={styles.previewNotice}>{notice === 'inline' ? NOTICE : ''}</p>
        <PodcastPlayerSheet preview dialogRef={dialog} titleId="podcast-preview-sheet-title"
            title="The first episode is coming soon" series={title} cover={cover}
            notice={notice === 'sheet' ? NOTICE : ''} onClose={() => dialog.current?.close()}
            onPlay={() => showUnavailableMessage('sheet')} />
    </>;
}
