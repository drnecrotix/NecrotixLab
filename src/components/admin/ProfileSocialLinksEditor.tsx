'use client';

import { useRef, useState } from 'react';
import { maxExtraProfileLinks, maxProfileLabelLength, maxProfileUrlLength, type ProfileSocialLink } from '@/lib/profile-social-links';

const input = 'mt-1.5 w-full rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2.5 text-sm focus:border-white/40 focus:outline-none';

export function ProfileSocialLinksEditor({ links }: { links: ProfileSocialLink[] }) {
    const [rows, setRows] = useState(() => links.map((link, index) => ({ ...link, id: index })));
    const next = useRef(links.length);
    const update = (id: number, patch: Partial<ProfileSocialLink>) => setRows(current =>
        current.map(row => row.id === id ? { ...row, ...patch } : row));

    return <fieldset className="min-w-0 space-y-4 rounded-xl border border-white/10 p-4" data-profile-social-editor>
        <legend className="px-2 text-sm font-semibold">More Info social links</legend>
        <p className="text-xs leading-relaxed text-white/65">Add up to {maxExtraProfileLinks} extra social profiles. These appear only in the More Info card, alongside the existing GitHub, Instagram and LinkedIn links.</p>
        <input type="hidden" name="profileSocialLinksEdited" value="1" />
        {rows.map(({ id, label, url }, index) => <div key={id} className="grid min-w-0 gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto] sm:items-end">
            <label className="min-w-0 text-xs text-white/70">Social name <span className="sr-only">{index + 1}</span>
                <input name="profileSocialLabel" className={input} value={label} maxLength={maxProfileLabelLength} required={Boolean(url.trim())}
                    placeholder="e.g. Threads" onChange={event => update(id, { label: event.target.value })} />
            </label>
            <label className="min-w-0 text-xs text-white/70">Profile URL <span className="sr-only">{index + 1}</span>
                <input name="profileSocialUrl" className={input} type="url" pattern="[hH][tT][tT][pP][sS]://.+" value={url}
                    maxLength={maxProfileUrlLength} required={Boolean(label.trim())} placeholder="https://…" onChange={event => update(id, { url: event.target.value })} />
            </label>
            <button type="button" className="min-h-11 justify-self-start rounded-lg border border-white/15 px-3 py-2 text-xs text-white/75 hover:bg-white/10"
                aria-label={'Remove social link ' + (index + 1)} onClick={() => setRows(current => current.filter(row => row.id !== id))}>Remove</button>
        </div>)}
        <button type="button" disabled={rows.length >= maxExtraProfileLinks} className="min-h-11 rounded-lg border border-white/20 px-4 py-2 text-sm hover:bg-white/10 disabled:opacity-40"
            onClick={() => {
                const id = next.current++;
                setRows(current => current.length >= maxExtraProfileLinks ? current : [...current, { id, label: '', url: '' }]);
            }}>Add social link</button>
    </fieldset>;
}
