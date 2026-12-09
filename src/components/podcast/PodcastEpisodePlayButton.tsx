'use client';

import { Pause, Play } from 'lucide-react';
import { usePodcastPlayback, type PodcastTrack } from './PodcastPlaybackProvider';

export function PodcastEpisodePlayButton({ track, className }: { track: PodcastTrack; className: string }) {
    const playback = usePodcastPlayback();
    if (!playback) return null;
    const playing = playback.playing && playback.active?.slug === track.slug && playback.active.audio === track.audio;

    return <button type="button" className={className} aria-label={(playing ? 'Pause: ' : 'Play: ') + track.title} onClick={() => playback.toggle(track)}>
        {playing ? <Pause aria-hidden="true" size={14} fill="currentColor" /> : <Play aria-hidden="true" size={14} fill="currentColor" />}
        {playing ? 'Pause' : 'Play'}
    </button>;
}
