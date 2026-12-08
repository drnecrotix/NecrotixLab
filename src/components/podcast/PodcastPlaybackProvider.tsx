'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { ChevronUp, Headphones, Pause, Play, RotateCcw, RotateCw, X } from 'lucide-react';

export type PodcastTrack = {
    slug: string;
    title: string;
    audio: string;
    cover?: string;
    series?: string;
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
const SPEEDS = [0.75, 1, 1.25, 1.5, 1.75, 2];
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

function clockTime(seconds: number) {
    const total = Math.floor(Number.isFinite(seconds) ? Math.max(0, seconds) : 0);
    const minutes = Math.floor(total / 60) % 60;
    const secs = String(total % 60).padStart(2, '0');
    return total >= 3600 ? Math.floor(total / 3600) + ':' + String(minutes).padStart(2, '0') + ':' + secs : minutes + ':' + secs;
}

function Artwork({ cover, large = false }: { cover?: string; large?: boolean }) {
    const shape = large ? 'aspect-square w-full max-w-[16rem] rounded-3xl' : 'size-10 shrink-0 rounded-lg';
    return cover ? <img src={cover} alt="" className={shape + ' object-cover'} /> :
        <span aria-hidden="true" className={shape + ' grid place-items-center bg-violet-500/15 text-violet-300'}>
            <Headphones className={large ? 'size-16' : 'size-5'} />
        </span>;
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
    const [rate, setRate] = useState(1);
    const [error, setError] = useState('');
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
        if (dialog.current && !dialog.current.open) dialog.current.showModal();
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
        element.playbackRate = rate;
        playCurrent();
    }, [pause, playCurrent, rate, storeCurrent]);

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

    const changeSpeed = (next: number) => {
        if (!SPEEDS.includes(next) || !audio.current) return;
        audio.current.playbackRate = next;
        setRate(next);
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
        root.style.setProperty('--podcast-dock-offset', '4.5rem');
        return () => { root.style.removeProperty('--podcast-dock-offset'); };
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
                    className="fixed inset-x-2 z-[138] mx-auto flex max-w-xl items-center gap-1 overflow-hidden rounded-2xl border border-white/15 bg-[#1a1523] px-2 py-1.5 text-white shadow-2xl sm:inset-x-5"
                    style={{ bottom: 'calc(max(var(--pwa-tabbar-offset, 0px), env(safe-area-inset-bottom, 0px)) + .5rem)' }}
                >
                    <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 origin-left bg-violet-300" style={{ transform: 'scaleX(' + progress + ')' }} />
                    <button type="button" onClick={openPlayer} aria-haspopup="dialog" aria-label={'Open podcast player: ' + active.title} className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-lg text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">
                        <Artwork cover={active.cover} />
                        <span className="grid min-w-0 flex-1">
                            <span className="truncate text-sm font-semibold">{active.title}</span>
                            <span className="truncate text-xs text-zinc-300">{error ? 'Tap for playback details' : active.series || 'NecrotixLab Podcast'}</span>
                        </span>
                        <ChevronUp aria-hidden="true" className="mr-1 size-4 shrink-0 text-zinc-300" />
                    </button>
                    <button type="button" aria-label={playing ? 'Pause' : 'Play'} onClick={() => toggle(active)} className={CONTROL + ' bg-violet-200 text-[#211629] hover:bg-white'}>
                        {playing ? <Pause aria-hidden="true" className="size-5" /> : <Play aria-hidden="true" className="size-5" />}
                    </button>
                </section>
            )}
            {active && (
                <dialog
                    ref={dialog}
                    aria-labelledby="podcast-now-playing-title"
                    className="fixed inset-x-0 bottom-0 top-auto mx-auto my-0 max-h-[100dvh] w-full max-w-xl overflow-y-auto rounded-t-[2rem] border border-white/15 bg-[#1a1523] p-5 pb-[max(1.25rem,env(safe-area-inset-bottom,0px))] text-white shadow-2xl backdrop:bg-black/65 sm:inset-y-0 sm:my-auto sm:max-h-[calc(100dvh-3rem)] sm:rounded-[2rem] sm:p-8"
                >
                    <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold uppercase tracking-widest text-violet-200">Now playing</p>
                        <button type="button" aria-label="Close podcast player" onClick={closePlayer} className={CONTROL + ' border border-white/20 hover:bg-white/10'}><X aria-hidden="true" className="size-5" /></button>
                    </div>
                    <div className="my-4 flex justify-center"><Artwork cover={active.cover} large /></div>
                    <h2 id="podcast-now-playing-title" className="break-words text-center text-2xl font-semibold sm:text-3xl">{active.title}</h2>
                    <p className="mt-1 break-words text-center text-sm text-zinc-300">{active.series || 'NecrotixLab Podcast'}</p>
                    <div className="mt-4">
                        <input
                            type="range"
                            min={0}
                            max={duration || 1}
                            step={0.1}
                            value={position}
                            disabled={!duration}
                            onChange={(event) => seek(Number(event.target.value))}
                            aria-label="Playback position"
                            aria-valuetext={clockTime(position) + ' of ' + clockTime(duration)}
                            className="h-10 w-full accent-violet-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                        />
                        <div className="flex justify-between text-xs tabular-nums text-zinc-300"><span>{clockTime(position)}</span><span>{clockTime(duration)}</span></div>
                    </div>
                    <div className="mt-4 flex items-center justify-center gap-4">
                        <button type="button" aria-label="Back 15 seconds" disabled={!duration} onClick={() => skip(-SKIP_SECONDS)} className={CONTROL + ' border border-white/20 hover:bg-white/10 disabled:opacity-40'}><RotateCcw aria-hidden="true" className="size-5" /></button>
                        <button type="button" aria-label={playing ? 'Pause episode' : 'Play episode'} onClick={() => toggle(active)} className={CONTROL + ' size-14 bg-violet-200 text-[#211629] hover:bg-white'}>
                            {playing ? <Pause aria-hidden="true" className="size-6" /> : <Play aria-hidden="true" className="size-6" />}
                        </button>
                        <button type="button" aria-label="Forward 15 seconds" disabled={!duration} onClick={() => skip(SKIP_SECONDS)} className={CONTROL + ' border border-white/20 hover:bg-white/10 disabled:opacity-40'}><RotateCw aria-hidden="true" className="size-5" /></button>
                    </div>
                    {error && <p role="status" className="mt-2 text-center text-sm text-violet-200">{error}</p>}
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                        <label className="flex items-center gap-2 text-sm text-zinc-300">
                            Speed
                            <select value={rate} onChange={(event) => changeSpeed(Number(event.target.value))} className="min-h-11 rounded-xl border border-white/20 bg-[#231b30] px-2 text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">
                                {SPEEDS.map((speed) => <option value={speed} key={speed}>{speed}×</option>)}
                            </select>
                        </label>
                        <Link href={'/podcast/' + encodeURIComponent(active.slug)} onClick={closePlayer} className="inline-flex min-h-11 items-center rounded-md text-sm underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">Episode details</Link>
                        <button type="button" onClick={dismiss} className="inline-flex min-h-11 items-center rounded-md text-sm text-zinc-300 underline underline-offset-4 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">Stop and hide</button>
                    </div>
                </dialog>
            )}
        </PlaybackContext.Provider>
    );
}
