'use client';

import { useRef, useState } from 'react';
import { MAX_PODCAST_PLATFORMS, PODCAST_PLATFORM_ICONS, type PodcastPlatform } from '@/lib/podcast-content';

const choices: Record<PodcastPlatform['icon'], string> = {
    spotify: 'Spotify', youtube: 'YouTube / YouTube Music', podcast: 'Podcast (Apple Podcasts or other)',
    rss: 'RSS', soundcloud: 'SoundCloud', amazon: 'Amazon', link: 'Generic link',
};
const field = 'mt-1 min-h-10 w-full rounded-lg border border-foreground/15 bg-background px-3 py-2 text-sm';
const control = 'inline-flex min-h-10 items-center rounded-lg border border-foreground/15 px-3 py-2 text-xs font-semibold disabled:opacity-40';

export function PodcastPlatformEditor({ initial }: { initial: PodcastPlatform[] }) {
    const [rows, setRows] = useState(() => initial.map((row, id) => ({ ...row, id })));
    const nextId = useRef(initial.length);
    function change(id: number, patch: Partial<PodcastPlatform>) {
        setRows(current => current.map(row => row.id === id ? { ...row, ...patch } : row));
    }
    function move(index: number, offset: number) {
        setRows(current => {
            const target = index + offset;
            if (target < 0 || target >= current.length) return current;
            const updated = current.slice();
            [updated[index], updated[target]] = [updated[target], updated[index]];
            return updated;
        });
    }
    return <fieldset className="space-y-3 rounded-xl border border-foreground/10 p-4">
        <legend className="px-2 text-sm font-semibold">Listening platforms</legend>
        <p className="text-sm text-muted-foreground">Add a name, choose an icon, and paste the public show link. Rows without a name and a valid HTTPS link are not shown. Move a platform up to give it priority.</p>
        <input type="hidden" name="platforms" value={JSON.stringify(rows.map(({ label, url, icon }) => ({ label, url, icon })))} />
        {rows.map((row, index) => <div key={row.id} className="space-y-2 border-t border-foreground/10 py-3">
            <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.65fr)_minmax(0,1fr)]">
                <label className="min-w-0 text-sm">Platform name<input className={field} maxLength={80} value={row.label} onChange={event => change(row.id, { label: event.target.value })} /></label>
                <label className="min-w-0 text-sm">HTTPS link<input className={field} type="url" maxLength={2048} placeholder="https://" value={row.url} onChange={event => change(row.id, { url: event.target.value })} /></label>
                <label className="min-w-0 text-sm">Icon<select className={field} value={row.icon} onChange={event => {
                    const icon = PODCAST_PLATFORM_ICONS.find(choice => choice === event.target.value) ?? 'link';
                    change(row.id, { icon });
                }}>{PODCAST_PLATFORM_ICONS.map(icon => <option key={icon} value={icon}>{choices[icon]}</option>)}</select></label>
            </div>
            <div className="flex flex-wrap gap-2">
                <button type="button" className={control} disabled={index === 0} onClick={() => move(index, -1)} aria-label={'Move platform ' + (index + 1) + ' up'}>Move up</button>
                <button type="button" className={control} disabled={index === rows.length - 1} onClick={() => move(index, 1)} aria-label={'Move platform ' + (index + 1) + ' down'}>Move down</button>
                <button type="button" className={control} onClick={() => setRows(current => current.filter(entry => entry.id !== row.id))} aria-label={'Remove platform ' + (index + 1)}>Remove</button>
            </div>
        </div>)}
        <button type="button" className={control} disabled={rows.length >= MAX_PODCAST_PLATFORMS} onClick={() => {
            const id = nextId.current++;
            setRows(current => [...current, { id, label: '', url: '', icon: 'link' }]);
        }}>Add platform</button>
    </fieldset>;
}
