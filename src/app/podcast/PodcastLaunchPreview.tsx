'use client';

import { useEffect, useRef, useState } from 'react';
import { Play } from 'lucide-react';
import styles from './podcast.module.css';

export function PodcastLaunchPreview() {
    const [showNotice, setShowNotice] = useState(false);
    const timer = useRef<number | null>(null);

    useEffect(() => () => {
        if (timer.current !== null) window.clearTimeout(timer.current);
    }, []);

    function showUnavailableMessage() {
        if (timer.current !== null) window.clearTimeout(timer.current);
        setShowNotice(true);
        timer.current = window.setTimeout(() => {
            setShowNotice(false);
            timer.current = null;
        }, 5000);
    }

    return <>
        <button type="button" className={styles.episodePlay} onClick={showUnavailableMessage}>
            <Play size={14} fill="currentColor" aria-hidden="true" /> Play
        </button>
        <p role="status" aria-atomic="true" className={styles.previewNotice}>
            {showNotice ? 'No audio has been uploaded yet. Check back for the first episode.' : ''}
        </p>
    </>;
}
