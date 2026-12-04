'use client';

import { Pause, Play } from 'lucide-react';
import { usePodcastPlayback, type PodcastTrack } from '@/components/podcast/PodcastPlaybackProvider';

export function PodcastEpisodePlay({ track, compact = false, label = 'Play episode' }: {
    track: PodcastTrack;
    compact?: boolean;
    label?: string;
}) {
    const playback = usePodcastPlayback();
    if (!playback) return null;
    const current = playback.active?.slug === track.slug && playback.active.audio === track.audio;
    const playing = Boolean(current && playback.playing);
    const action = playing ? 'Pause episode' : label;
    const Icon = playing ? Pause : Play;
    return (
        <button type="button" aria-label={action + ': ' + track.title} onClick={() => playback.toggle(track)}
            className={(compact
                ? 'grid size-11 shrink-0 place-items-center rounded-full border border-foreground/20 hover:bg-foreground/10'
                : 'inline-flex min-h-11 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-semibold text-background hover:opacity-90')
                + ' focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-foreground'}>
            <Icon aria-hidden="true" className="size-4" fill="currentColor" />
            {!compact && action}
        </button>
    );
}
