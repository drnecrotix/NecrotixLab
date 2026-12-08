'use client';

import { useState } from 'react';
import { Headphones, Pause, Play } from 'lucide-react';
import { usePodcastPlayback } from '@/components/podcast/PodcastPlaybackProvider';

export function PodcastPlayer({ audio, youtube, spotify, title, slug, cover, series, description, persistent = false, playButtonClassName }: {
    audio: string;
    youtube: string;
    spotify: string;
    title: string;
    slug: string;
    cover?: string;
    series?: string;
    description?: string;
    persistent?: boolean;
    playButtonClassName?: string;
}) {
    const [video, setVideo] = useState(false);
    const playback = usePodcastPlayback();
    const isCurrent = playback?.active?.slug === slug && playback.active.audio === audio;
    const playing = Boolean(isCurrent && playback?.playing);
    return <div className="space-y-4">
        {audio && (persistent && playback ? <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => playback.toggle({ audio, title, slug, cover, series, description: description?.slice(0, 1300) })}
                className={playButtonClassName || "inline-flex min-h-11 items-center gap-2 rounded-full bg-violet-200 px-5 py-2.5 text-sm font-semibold text-[#211629] hover:bg-violet-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"}>
                {playing ? <Pause aria-hidden="true" className="size-4" /> : <Play aria-hidden="true" className="size-4" />}
                {playing ? 'Pause episode' : 'Listen to episode'}
            </button>
            {isCurrent && <button type="button" onClick={playback.openPlayer} aria-haspopup="dialog"
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-foreground/15 px-4 py-2 text-sm font-medium hover:bg-foreground/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">
                <Headphones aria-hidden="true" className="size-4" /> Open player
            </button>}
            {isCurrent && playback.error && <p role="status" className="basis-full text-sm text-muted-foreground">{playback.error}</p>}
        </div> : <audio className="w-full" controls preload="none" src={audio} onPlay={playback?.pause} />)}
        {youtube && (video ? <iframe className="aspect-video w-full rounded-xl border-0" title={title} src={'https://www.youtube-nocookie.com/embed/' + youtube + '?autoplay=1'} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" /> : <button type="button" onClick={() => { playback?.pause(); setVideo(true); }} className="w-full rounded-xl border border-foreground/15 py-4 text-sm font-medium">Load YouTube video (external service)</button>)}
        {(youtube || spotify) && <div className="flex flex-wrap gap-4 text-sm underline underline-offset-4">
            {spotify && <a href={spotify} target="_blank" rel="noopener noreferrer">Listen on Spotify</a>}
            {youtube && <a href={'https://www.youtube.com/watch?v=' + youtube} target="_blank" rel="noopener noreferrer">Watch on YouTube</a>}
        </div>}
    </div>;
}
