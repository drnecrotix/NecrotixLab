'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { ChevronUp, PanelRight, Pause, Play, RotateCcw, RotateCw, Volume2, VolumeX } from 'lucide-react';
import { clockTime, openPodcastSheet, PodcastArtwork, PodcastPlayerSheet } from './PodcastPlayerSheet';
import styles from './podcast-player.module.css';

export type PodcastTrack = {
    slug: string;
    title: string;
    audio: string;
    cover?: string;
    series?: string;
    description?: string;
};

type PlaybackApi = {
    active: PodcastTrack | null;
    playing: boolean;
    error: string;
    toggle: (track: PodcastTrack) => void;
    pause: () => void;
    openPlayer: () => void;
};

const PlaybackContext = createContext<PlaybackApi | null>(null);
const CONTROL = 'grid size-11 shrink-0 place-items-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2';
const SKIP_SECONDS = 15;

function positionKey(slug: string) {
    return 'necrotixlab:podcast:position:' + slug;
}

function savedPosition(slug: string) {
    try {
        const value = Number(localStorage.getItem(positionKey(slug)));
        return Number.isFinite(value) && value > 0 ? value : 0;
    } catch { return 0; }
}

function savePosition(slug: string, value: number) {
    if (!Number.isFinite(value) || value < 0) return;
    try {
        if (value) localStorage.setItem(positionKey(slug), String(value));
        else localStorage.removeItem(positionKey(slug));
    } catch { /* Storage is optional. */ }
}

export function usePodcastPlayback() {
    return useContext(PlaybackContext);
}

export function PodcastPlaybackProvider({ children }: { children: ReactNode }) {
    const audio = useRef<HTMLAudioElement>(null);
    const dialog = useRef<HTMLDialogElement>(null);
    const trackRef = useRef<PodcastTrack | null>(null);
    const pendingResume = useRef(0);
    const lastWrite = useRef(0);
    const requestId = useRef(0);
    const [active, setActive] = useState<PodcastTrack | null>(null);
    const [playing, setPlaying] = useState(false);
    const [position, setPosition] = useState(0);
    const [duration, setDuration] = useState(0);
    const [error, setError] = useState('');
    const [volume, setVolume] = useState(1);
    const [muted, setMuted] = useState(false);
    const pathname = usePathname() || '/';
    const admin = pathname === '/admin' || pathname.startsWith('/admin/');
    const dock = Boolean(active) && !admin;

    const storeCurrent = useCallback(() => {
        const element = audio.current;
        const track = trackRef.current;
        if (element && track && element.readyState >= 1 && !pendingResume.current) {
            savePosition(track.slug, element.ended ? 0 : element.currentTime);
        }
    }, []);

    const playCurrent = useCallback(() => {
        const element = audio.current;
        if (!element || !trackRef.current) return;
        const request = ++requestId.current;
        setError('');
        void element.play().catch(() => {
            if (requestId.current === request) {
                setPlaying(false);
                setError('Audio could not start. Tap Play to try again.');
            }
        });
    }, []);

    const pause = useCallback(() => {
        requestId.current++;
        audio.current?.pause();
    }, []);

    const closePlayer = useCallback(() => {
        if (dialog.current?.open) dialog.current.close();
    }, []);

    const openPlayer = useCallback(() => {
        openPodcastSheet(dialog.current);
    }, []);

    const toggle = useCallback((track: PodcastTrack) => {
        const element = audio.current;
        if (!element || !track.audio) return;
        const current = trackRef.current;
        if (current?.slug === track.slug && current.audio === track.audio) {
            if (element.paused) playCurrent();
            else pause();
            return;
        }
        storeCurrent();
        pause();
        trackRef.current = track;
        pendingResume.current = savedPosition(track.slug);
        lastWrite.current = 0;
        setActive(track);
        setPlaying(false);
        setDuration(0);
        setPosition(0);
        // Keep one persistent element, and call play in the original tap to
        // comply with mobile browser user-activation requirements.
        element.src = track.audio;
        playCurrent();
    }, [pause, playCurrent, storeCurrent]);

    const seek = useCallback((time: number) => {
        const element = audio.current;
        if (!element || !Number.isFinite(element.duration) || !Number.isFinite(time)) return;
        pendingResume.current = 0;
        element.currentTime = Math.max(0, Math.min(time, element.duration));
        setPosition(element.currentTime);
        storeCurrent();
    }, [storeCurrent]);

    const skip = useCallback((delta: number) => {
        if (audio.current) seek(audio.current.currentTime + delta);
    }, [seek]);

    const dismiss = () => {
        storeCurrent();
        pause();
        closePlayer();
        trackRef.current = null;
        pendingResume.current = 0;
        audio.current?.removeAttribute('src');
        audio.current?.load();
        setActive(null);
        setPlaying(false);
        setDuration(0);
        setPosition(0);
        setError('');
    };

    const syncPosition = (element: HTMLAudioElement) => {
        const length = Number.isFinite(element.duration) ? element.duration : 0;
        const time = Math.max(0, Math.min(element.currentTime, length));
        setDuration(length);
        setPosition(time);
        if (length > 0 && 'mediaSession' in navigator) {
            try { navigator.mediaSession.setPositionState({ duration: length, position: time, playbackRate: element.playbackRate }); }
            catch { /* The browser may not implement position reporting. */ }
        }
    };

    useEffect(() => {
        if (!dock) return;
        const root = document.documentElement;
        const desktop = window.matchMedia('(min-width: 640px)');
        const reserveDockSpace = () => root.style.setProperty('--podcast-dock-offset', desktop.matches ? '5.25rem' : '4.5rem');
        reserveDockSpace();
        desktop.addEventListener('change', reserveDockSpace);
        return () => {
            desktop.removeEventListener('change', reserveDockSpace);
            root.style.removeProperty('--podcast-dock-offset');
        };
    }, [dock]);

    useEffect(() => {
        if (!admin) return;
        pause();
        closePlayer();
    }, [admin, closePlayer, pause]);

    useEffect(() => {
        const onHidden = () => { if (document.visibilityState === 'hidden') storeCurrent(); };
        document.addEventListener('visibilitychange', onHidden);
        window.addEventListener('pagehide', storeCurrent);
        return () => {
            document.removeEventListener('visibilitychange', onHidden);
            window.removeEventListener('pagehide', storeCurrent);
        };
    }, [storeCurrent]);

    useEffect(() => {
        if (!active || admin || !('mediaSession' in navigator)) return;
        const session = navigator.mediaSession;
        if (typeof MediaMetadata !== 'undefined') {
            try {
                session.metadata = new MediaMetadata({
                    title: active.title,
                    artist: active.series || 'NecrotixLab Podcast',
                    artwork: active.cover ? [{ src: new URL(active.cover, window.location.origin).href }] : [],
                });
            } catch { /* Play controls still work if artwork is unsupported. */ }
        }

        const handlers: [MediaSessionAction, MediaSessionActionHandler][] = [
            ['play', playCurrent], ['pause', pause],
            ['seekbackward', (details) => skip(-(details.seekOffset ?? SKIP_SECONDS))],
            ['seekforward', (details) => skip(details.seekOffset ?? SKIP_SECONDS)],
            ['seekto', (details) => { if (details.seekTime != null) seek(details.seekTime); }],
        ];
        for (const [action, handler] of handlers) {
            try { session.setActionHandler(action, handler); } catch { /* Platform support varies. */ }
        }
        return () => {
            session.metadata = null;
            for (const [action] of handlers) {
                try { session.setActionHandler(action, null); } catch { /* Platform support varies. */ }
            }
            try { session.setPositionState(); } catch { /* Platform support varies. */ }
        };
    }, [active, admin, pause, playCurrent, seek, skip]);

    useEffect(() => {
        if (!('mediaSession' in navigator)) return;
        try { navigator.mediaSession.playbackState = active && !admin ? (playing ? 'playing' : 'paused') : 'none'; }
        catch { /* Platform support varies. */ }
    }, [active, admin, playing]);

    const controls = useMemo(() => ({ active, playing, error, toggle, pause, openPlayer }),
        [active, playing, error, toggle, pause, openPlayer]);
    const progress = duration > 0 ? position / duration : 0;
    return (
        <PlaybackContext.Provider value={controls}>
            {children}
            <audio
                ref={audio}
                preload="none"
                hidden
                onLoadedMetadata={({ currentTarget }) => {
                    const resume = pendingResume.current;
                    pendingResume.current = 0;
                    if (resume > 0 && resume < currentTarget.duration - 1) currentTarget.currentTime = resume;
                    syncPosition(currentTarget);
                }}
                onDurationChange={({ currentTarget }) => syncPosition(currentTarget)}
                onRateChange={({ currentTarget }) => syncPosition(currentTarget)}
                onTimeUpdate={({ currentTarget }) => {
                    syncPosition(currentTarget);
                    const now = Date.now();
                    if (now - lastWrite.current >= 5000 && !currentTarget.paused && !currentTarget.ended) {
                        lastWrite.current = now;
                        storeCurrent();
                    }
                }}
                onPlay={() => setPlaying(true)}
                onPause={({ currentTarget }) => {
                    if (currentTarget.paused) {
                        setPlaying(false);
                        storeCurrent();
                    }
                }}
                onVolumeChange={({ currentTarget }) => {
                    setVolume(currentTarget.volume);
                    setMuted(currentTarget.muted);
                }}
                onEnded={() => { setPlaying(false); storeCurrent(); }}
                onError={() => {
                    if (!trackRef.current) return;
                    setPlaying(false);
                    setError('Audio is unavailable. Check your connection and try again.');
                }}
            />
            {active && dock && (
                <section
                    aria-label="Podcast mini player"
                    className={styles.dock + " fixed inset-x-2 z-[138] mx-auto flex max-w-[76rem] items-center gap-2 overflow-hidden rounded-2xl border px-2 py-1.5 shadow-2xl sm:inset-x-5"}
                    style={{ bottom: 'calc(max(var(--pwa-tabbar-offset, 0px), env(safe-area-inset-bottom, 0px)) + var(--podcast-dock-gap, .5rem))' }}
                >
                    <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 origin-left bg-violet-300" style={{ transform: 'scaleX(' + progress + ')' }} />
                    <button type="button" onClick={openPlayer} aria-haspopup="dialog" aria-label={'Open podcast player: ' + active.title} className={styles.dockIdentity + " flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-lg text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"}>
                        <PodcastArtwork cover={active.cover} />
                        <span className="grid min-w-0 flex-1">
                            <span className="truncate text-sm font-semibold">{active.title}</span>
                            <span className={styles.dockText + " truncate text-xs"}>{error ? 'Tap for playback details' : active.series || 'NecrotixLab Podcast'}</span>
                        </span>
                        <ChevronUp aria-hidden="true" className={styles.dockText + " " + styles.dockChevron + " mr-1 size-4 shrink-0"} />
                    </button>
                    <div className={styles.dockCenter}>
                        <div className={styles.dockTransport}>
                            <button type="button" aria-label="Back 15 seconds" disabled={!duration} onClick={() => skip(-SKIP_SECONDS)} className={styles.dockSkip}>
                                <RotateCcw aria-hidden="true" size={22} /><span aria-hidden="true">15</span>
                            </button>
                            <button type="button" aria-label={playing ? 'Pause' : 'Play'} onClick={() => toggle(active)} className={CONTROL + ' ' + styles.dockPlay + ' bg-[#7824d0] text-white hover:bg-[#6a20b8]'}>
                                {playing ? <Pause aria-hidden="true" className="size-5" /> : <Play aria-hidden="true" className="size-5" />}
                            </button>
                            <button type="button" aria-label="Forward 15 seconds" disabled={!duration} onClick={() => skip(SKIP_SECONDS)} className={styles.dockSkip}>
                                <RotateCw aria-hidden="true" size={22} /><span aria-hidden="true">15</span>
                            </button>
                        </div>
                        <div className={styles.dockProgress} style={{ '--dock-progress': (100 * progress) + '%' } as CSSProperties}>
                            <span>{clockTime(position)}</span>
                            <input type="range" min={0} max={duration || 1} step={0.1} value={position}
                                disabled={!duration} onChange={(event) => seek(Number(event.target.value))}
                                aria-label="Playback position in mini player"
                                aria-valuetext={clockTime(position) + ' of ' + clockTime(duration)} />
                            <span>{clockTime(duration)}</span>
                        </div>
                    </div>
                    <div className={styles.dockUtility}>
                        <div className={styles.dockVolume}>
                            <button type="button" aria-label={muted || volume === 0 ? 'Unmute podcast' : 'Mute podcast'} onClick={() => {
                                const element = audio.current;
                                if (!element) return;
                                if (element.volume === 0) {
                                    element.volume = .65;
                                    element.muted = false;
                                } else element.muted = !element.muted;
                            }}>
                                {muted || volume === 0 ? <VolumeX size={17} aria-hidden="true" /> : <Volume2 size={17} aria-hidden="true" />}
                            </button>
                            <input type="range" min={0} max={1} step={.01} value={muted ? 0 : volume}
                                aria-label="Podcast volume" aria-valuetext={Math.round((muted ? 0 : volume) * 100) + '%'}
                                onChange={(event) => {
                                    const element = audio.current;
                                    if (!element) return;
                                    element.volume = Number(event.target.value);
                                    element.muted = false;
                                }} />
                        </div>
                        <button type="button" onClick={openPlayer} aria-haspopup="dialog" className={styles.dockDetails}>
                            <PanelRight aria-hidden="true" size={16} /> Episode info
                        </button>
                    </div>
                </section>
            )}
            {active && <PodcastPlayerSheet
                dialogRef={dialog} titleId="podcast-now-playing-title" title={active.title}
                series={active.series || 'NecrotixLab Podcast'} cover={active.cover}
                duration={duration} position={position} playing={playing} notice={error}
                description={active.description} episodeHref={'/podcast/' + encodeURIComponent(active.slug)}
                onClose={closePlayer} onPlay={() => toggle(active)} onSeek={seek} onSkip={skip}
                onDismiss={dismiss}
            />}
        </PlaybackContext.Provider>
    );
}
