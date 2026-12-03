'use client';

import { useState } from 'react';

export function PodcastPlayer({ audio, youtube, spotify, title, slug }: { audio: string; youtube: string; spotify: string; title: string; slug: string }) {
    const [video, setVideo] = useState(false);
    const key = 'necrotixlab:podcast:position:' + slug;
    return <div className="space-y-4">
        {audio && <audio className="w-full" controls preload="none" src={audio}
            onLoadedMetadata={(event) => {
                try { const t = Number(localStorage.getItem(key)); if (Number.isFinite(t) && t > 0 && t < event.currentTarget.duration) event.currentTarget.currentTime = t; } catch { /* Storage may be disabled. */ }
            }}
            onPause={(event) => { try { localStorage.setItem(key, String(event.currentTarget.currentTime)); } catch { /* Storage may be disabled. */ } }}
            onEnded={() => { try { localStorage.removeItem(key); } catch { /* Storage may be disabled. */ } }}
        />}
        {youtube && (video ? <iframe className="aspect-video w-full rounded-xl border-0" title={title} src={'https://www.youtube-nocookie.com/embed/' + youtube + '?autoplay=1'} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" /> : <button type="button" onClick={() => setVideo(true)} className="w-full rounded-xl border border-foreground/15 py-4 text-sm font-medium">Load YouTube video (external service)</button>)}
        <div className="flex flex-wrap gap-4 text-sm underline underline-offset-4">
            {spotify && <a href={spotify} target="_blank" rel="noopener noreferrer">Listen on Spotify</a>}
            {youtube && <a href={'https://www.youtube.com/watch?v=' + youtube} target="_blank" rel="noopener noreferrer">Watch on YouTube</a>}
        </div>
    </div>;
}
