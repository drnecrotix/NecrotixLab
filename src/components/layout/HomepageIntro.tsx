'use client';

import { useEffect, useState } from 'react';
import { LoadingScreen } from './LoadingScreen';

const sessionKey = 'portfolioLoaded';

function alreadyPlayed() {
    try {
        return window.sessionStorage.getItem(sessionKey) === 'true';
    } catch {
        return false;
    }
}

function rememberPlayed() {
    try {
        window.sessionStorage.setItem(sessionKey, 'true');
    } catch {
        // A restricted browser can still show and dismiss the intro.
    }
}

/** Keep the homepage server-rendered; layer the original signature over it only after hydration. */
export function HomepageIntro() {
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        if (window.location.hash || alreadyPlayed()) return;
        const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
        if (motionPreference.matches) return;
        const frame = window.requestAnimationFrame(() => {
            if (!motionPreference.matches && !window.location.hash) setVisible(true);
        });
        return () => window.cancelAnimationFrame(frame);
    }, []);

    useEffect(() => {
        if (!visible) return;
        const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
        const dismiss = () => {
            rememberPlayed();
            setVisible(false);
        };
        const keyboard = (event: KeyboardEvent) => {
            // Let keyboard visitors reach the already-rendered page immediately.
            if (event.key === 'Escape' || event.key === 'Tab') dismiss();
        };
        const preferenceChanged = (event: MediaQueryListEvent) => {
            if (event.matches) dismiss();
        };
        const safetyTimer = window.setTimeout(dismiss, 3000);
        window.addEventListener('keydown', keyboard);
        window.addEventListener('hashchange', dismiss);
        motionPreference.addEventListener('change', preferenceChanged);
        return () => {
            window.clearTimeout(safetyTimer);
            window.removeEventListener('keydown', keyboard);
            window.removeEventListener('hashchange', dismiss);
            motionPreference.removeEventListener('change', preferenceChanged);
        };
    }, [visible]);

    if (!visible) return null;
    return <LoadingScreen duration={2000} onComplete={() => {
        rememberPlayed();
        setVisible(false);
    }} />;
}
