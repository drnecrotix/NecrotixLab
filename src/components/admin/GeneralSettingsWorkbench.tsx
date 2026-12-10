'use client';

import Link from 'next/link';
import { useState, type CSSProperties, type ReactNode } from 'react';
import {
    AtSign,
    Check,
    Clock3,
    ChevronRight,
    Monitor,
    ExternalLink,
    Globe2,
    Mail,
    MapPin,
    Palette,
    Settings2,
    ShieldCheck,
    Smartphone,
    SunMoon,
} from 'lucide-react';
import { MediaPicker } from '@/components/admin/MediaPicker';
import { SettingsSaveButton } from './SettingsSaveButton';
import { normalizeSettingsSection, type SectionId } from '@/lib/admin-settings-sections';
import { AdminPreferences } from './AdminPreferences';
import type { GeneralSiteSettings } from '@/lib/site-settings';
import { updateGeneralSettings, updatePageAccessSettings } from '@/app/admin/(protected)/settings/actions';

type AccessKey = 'wiki' | 'blog' | 'gallery' | 'store' | 'projects' | 'journey' | 'resume' | 'podcast';
type AccessValue = 'PUBLIC' | 'ADMIN_ONLY' | 'DISABLED';
type AccessSettings = Record<AccessKey, AccessValue>;

const fieldControl = 'min-h-11 w-full min-w-0 max-w-full rounded-lg border border-border bg-background px-3.5 py-2.5 text-base text-foreground placeholder:text-muted-foreground sm:text-sm';
const input = `mt-2 ${fieldControl}`;

const sectionGroups: Array<{ label: string; items: Array<{ id: SectionId; label: string; hint: string; icon: typeof Settings2 }> }> = [
    { label: 'Website', items: [
        { id: 'identity', label: 'Identity', hint: 'Name, description and favicon', icon: Globe2 },
        { id: 'appearance', label: 'Appearance', hint: 'Public theme and accent', icon: Palette },
        { id: 'contact', label: 'Contact', hint: 'Public details and form delivery', icon: Mail },
        { id: 'social', label: 'Social profiles', hint: 'Public profile links', icon: AtSign },
        { id: 'regional', label: 'Regional', hint: 'Locale and timezone', icon: Clock3 },
    ] },
    { label: 'Publishing', items: [
        { id: 'access', label: 'Page availability', hint: 'Public, admin only or off', icon: ShieldCheck },
    ] },
    { label: 'This browser', items: [
        { id: 'workspace', label: 'Workspace', hint: 'Density and traffic refresh', icon: Monitor },
    ] },
];
const sections = sectionGroups.flatMap((group) => group.items);

const accessMeta: Record<AccessKey, { title: string; path: string; description: string }> = {
    wiki: { title: 'Wiki', path: '/wiki', description: 'Wiki index, articles and FAQ pages.' },
    blog: { title: 'Blog', path: '/blog', description: 'Journal archive and public publications.' },
    podcast: { title: 'Podcast', path: '/podcast', description: 'Podcast landing page and individual episodes.' },
    gallery: { title: 'Gallery', path: '/gallery', description: 'Gallery index and individual works.' },
    store: { title: 'Store', path: '/store', description: 'Catalog, product pages and checkout entry points.' },
    projects: { title: 'Projects', path: '/projects', description: 'Portfolio index and individual project pages.' },
    journey: { title: 'Journey', path: '/journey', description: 'Experience and career timeline (/journey and /experience).' },
    resume: { title: 'Resume', path: '/resume', description: 'Public resume and career dossier.' },
};

const accessOptions: Array<{ value: AccessValue; label: string }> = [
    { value: 'PUBLIC', label: 'Public' },
    { value: 'ADMIN_ONLY', label: 'Admin only' },
    { value: 'DISABLED', label: 'Off' },
];

function normalizeAccent(value: string) {
    return /^#[0-9a-fA-F]{6}$/.test(value) ? value : '#d1ff4d';
}

function safeLocalTime(timezone: string, locale: string) {
    try {
        return new Intl.DateTimeFormat(locale || 'en', {
            timeZone: timezone || 'Europe/Sofia',
            hour: '2-digit',
            minute: '2-digit',
            weekday: 'short',
        }).format(new Date());
    } catch {
        return 'Timezone preview unavailable';
    }
}

function Panel({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
    return (
        <section>
            <div className="mb-5">
                <h3 className="text-base font-semibold text-foreground">{title}</h3>
                {description ? <p className="mt-1 max-w-2xl text-sm leading-6 text-muted-foreground">{description}</p> : null}
            </div>
            {children}
        </section>
    );
}

function SettingsRail({ active, onChange }: { active: SectionId; onChange: (id: SectionId) => void }) {
    return (
        <nav aria-label="Settings sections" className="min-w-0">
            <label className="block text-xs font-medium text-muted-foreground sm:hidden">
                Settings section
                <select aria-label="Settings section" value={active} onChange={(event) => onChange(normalizeSettingsSection(event.target.value))} className={input}>
                    {sectionGroups.map((group) => <optgroup key={group.label} label={group.label}>
                        {group.items.map((section) => <option key={section.id} value={section.id}>{section.label}</option>)}
                    </optgroup>)}
                </select>
            </label>
            <div className="hidden gap-4 sm:grid sm:grid-cols-3 xl:grid-cols-1">
                {sectionGroups.map((group) => <div key={group.label} className="min-w-0">
                    <p className="mb-1.5 px-2 text-xs font-semibold text-muted-foreground">{group.label}</p>
                    <div className="space-y-0.5">
                        {group.items.map((section) => {
                            const Icon = section.icon;
                            const selected = active === section.id;
                            return (
                                <button key={section.id} type="button" aria-pressed={selected} onClick={() => onChange(section.id)} className={`flex min-h-11 w-full items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-sm transition-colors ${selected ? 'border-violet-500/25 bg-violet-500/10 font-semibold text-violet-800 dark:text-violet-200' : 'border-transparent text-muted-foreground hover:bg-foreground/5 hover:text-foreground'}`}>
                                    <Icon aria-hidden="true" className="size-4 shrink-0" />
                                    <span className="min-w-0 [overflow-wrap:anywhere]">{section.label}</span>
                                    {selected ? <ChevronRight className="ml-auto size-3.5 shrink-0" aria-hidden="true" /> : null}
                                </button>
                            );
                        })}
                    </div>
                </div>)}
            </div>
        </nav>
    );
}

function PreviewFrame({ settings, active }: { settings: GeneralSiteSettings; active: SectionId }) {
    const accent = normalizeAccent(settings.accentColor);
    const dark = settings.defaultTheme === 'dark';
    const socials = [
        ['GitHub', settings.socialLinks.github], ['Instagram', settings.socialLinks.instagram], ['LinkedIn', settings.socialLinks.linkedin],
        ['X', settings.socialLinks.twitter], ['Discord', settings.socialLinks.discord], ['Spotify', settings.socialLinks.spotify],
    ].filter(([, value]) => Boolean(value));
    const previewStyle = { '--preview-accent': accent } as CSSProperties;

    return (
        <aside className="admin-settings-preview overflow-hidden rounded-xl border border-white/10 bg-[#15131a] shadow-[0_24px_80px_-48px_rgba(0,0,0,0.95)]" style={previewStyle}>
            <div className="flex items-center justify-between border-b border-white/[0.07] px-4 py-3">
                <div><p className="font-mono text-[8px] uppercase tracking-[0.28em] text-white/65">Live preview</p><p className="mt-1 text-xs font-semibold text-white/80">{sections.find((item) => item.id === active)?.label}</p></div>
                <span className="flex items-center gap-1.5 rounded-full border border-emerald-400/15 bg-emerald-400/[0.055] px-2 py-1 text-[9px] text-emerald-200/70"><span className="size-1.5 rounded-full bg-emerald-300" /> Live</span>
            </div>
            <div className="p-4">
                {active === 'identity' ? (
                    <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#050505]">
                        <div className="flex items-center gap-2 border-b border-white/[0.06] px-3 py-2.5"><span className="size-2 rounded-full bg-white/15" /><span className="size-2 rounded-full bg-white/10" /><span className="size-2 rounded-full bg-white/10" /><span className="ml-2 truncate font-mono text-[8px] text-white/60">necrotixlab.com</span></div>
                        <div className="p-5">
                            <div className="flex items-start gap-3">
                                <div className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-xl border border-white/10 bg-white/[0.035]">
                                    {settings.faviconUrl ? <img src={settings.faviconUrl} alt="Favicon preview" className="size-8 object-contain" /> : <Globe2 className="size-5 text-white/35" />}
                                </div>
                                <div className="min-w-0"><p className="truncate text-base font-semibold text-white">{settings.siteName || 'Untitled site'}</p><p className="mt-1 line-clamp-3 text-[11px] leading-5 text-white/65">{settings.siteDescription || 'No site description yet.'}</p></div>
                            </div>
                            <div className="mt-5 h-1 w-14 rounded-full" style={{ background: accent }} />
                        </div>
                    </div>
                ) : null}

                {active === 'appearance' ? (
                    <div className={`overflow-hidden rounded-2xl border ${dark ? 'border-white/10 bg-black text-white' : 'border-black/10 bg-[#f4f4f1] text-black'}`}>
                        <div className={`flex items-center justify-between border-b px-4 py-3 ${dark ? 'border-white/10' : 'border-black/10'}`}><span className="text-xs font-semibold">{settings.siteName}</span><div className="flex items-center gap-2"><span className="size-2 rounded-full" style={{ background: accent }} /><SunMoon className="size-3.5 opacity-50" /></div></div>
                        <div className="p-5"><p className="font-mono text-[8px] uppercase tracking-[0.25em] opacity-40">Theme preview</p><h4 className="mt-3 text-2xl font-semibold tracking-[-0.04em]">Visual identity</h4><p className="mt-2 text-[11px] leading-5 opacity-45">Public theme defaults update here before you save.</p><div className="mt-5 flex gap-2"><span className="rounded-lg px-3 py-1.5 text-[9px] font-semibold text-black" style={{ background: accent }}>Accent</span><span className={`rounded-lg border px-3 py-1.5 text-[9px] ${dark ? 'border-white/10' : 'border-black/10'}`}>{settings.allowDayMode ? 'Theme toggle on' : 'Theme locked'}</span></div></div>
                    </div>
                ) : null}

                {active === 'contact' ? (
                    <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4"><p className="font-mono text-[8px] uppercase tracking-[0.24em] text-white/60">Public contact</p><div className="mt-4 space-y-3"><div className="flex items-center gap-3"><Mail className="size-4 text-white/65" /><span className="truncate text-xs text-white/70">{settings.contactDetails.email || 'No public email'}</span></div><div className="flex items-center gap-3"><Smartphone className="size-4 text-white/65" /><span className="truncate text-xs text-white/70">{settings.contactDetails.phone || 'No phone'}</span></div><div className="flex items-center gap-3"><MapPin className="size-4 text-white/65" /><span className="truncate text-xs text-white/70">{settings.contactDetails.location || 'No location'}</span></div><div className="flex items-center gap-3"><ExternalLink className="size-4 text-white/65" /><span className="truncate text-xs text-white/70">{settings.contactDetails.website || 'No website'}</span></div></div><div className="mt-4 border-t border-white/[0.07] pt-3 text-[9px] text-white/60">Form recipient: {settings.contactDetails.formRecipientEmail || settings.contactDetails.email || 'EMAIL_USER fallback'}</div></div>
                ) : null}

                {active === 'social' ? <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4"><p className="font-mono text-[8px] uppercase tracking-[0.24em] text-white/60">Visible profiles</p><div className="mt-4 grid grid-cols-2 gap-2">{socials.length ? socials.map(([name]) => <div key={name} className="flex items-center gap-2 rounded-xl border border-white/[0.07] bg-black/20 px-3 py-2.5 text-[10px] text-white/65"><span className="size-1.5 rounded-full" style={{ background: accent }} /><span>{name}</span></div>) : <p className="col-span-2 py-8 text-center text-xs text-white/65">No public social profiles.</p>}</div></div> : null}

                {active === 'regional' ? <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5 text-center"><Clock3 className="mx-auto size-5 text-white/35" /><p className="mt-3 text-2xl font-semibold tracking-[-0.04em] text-white">{safeLocalTime(settings.timezone, settings.locale)}</p><p className="mt-2 font-mono text-[9px] uppercase tracking-[0.18em] text-white/60">{settings.timezone}</p><div className="mt-5 flex justify-center gap-2"><span className="rounded-full border border-white/10 px-2.5 py-1 text-[9px] text-white/45">{settings.locale}</span><span className="rounded-full border border-white/10 px-2.5 py-1 text-[9px] text-white/45">IANA timezone</span></div></div> : null}
            </div>
        </aside>
    );
}

export function GeneralSettingsWorkbench({ initialSettings, initialAccess, initialSection }: { initialSettings: GeneralSiteSettings; initialAccess: AccessSettings; initialSection: SectionId }) {
    const [active, setActive] = useState<SectionId>(initialSection);
    const [settings, setSettings] = useState(initialSettings);
    const [access, setAccess] = useState(initialAccess);
    const accent = normalizeAccent(settings.accentColor);
    const setTop = <K extends keyof GeneralSiteSettings,>(key: K, value: GeneralSiteSettings[K]) => setSettings((current) => ({ ...current, [key]: value }));
    const setContact = <K extends keyof GeneralSiteSettings['contactDetails'],>(key: K, value: GeneralSiteSettings['contactDetails'][K]) => setSettings((current) => ({ ...current, contactDetails: { ...current.contactDetails, [key]: value } }));
    const setSocial = <K extends keyof GeneralSiteSettings['socialLinks'],>(key: K, value: GeneralSiteSettings['socialLinks'][K]) => setSettings((current) => ({ ...current, socialLinks: { ...current.socialLinks, [key]: value } }));
    const currentSection = sections.find((section) => section.id === active);
    const showPreview = active !== 'access' && active !== 'workspace';

    const generalFields = <><input type="hidden" name="siteName" value={settings.siteName} /><input type="hidden" name="siteDescription" value={settings.siteDescription} /><input type="hidden" name="faviconUrl" value={settings.faviconUrl} /><input type="hidden" name="defaultTheme" value={settings.defaultTheme} />{settings.allowDayMode ? <input type="hidden" name="allowDayMode" value="on" /> : null}<input type="hidden" name="accentColor" value={settings.accentColor} /><input type="hidden" name="locale" value={settings.locale} /><input type="hidden" name="timezone" value={settings.timezone} /><input type="hidden" name="email" value={settings.contactDetails.email} /><input type="hidden" name="formRecipientEmail" value={settings.contactDetails.formRecipientEmail} /><input type="hidden" name="phone" value={settings.contactDetails.phone} /><input type="hidden" name="location" value={settings.contactDetails.location} /><input type="hidden" name="website" value={settings.contactDetails.website} /><input type="hidden" name="viberUrl" value={settings.contactDetails.viberUrl} /><input type="hidden" name="whatsappUrl" value={settings.contactDetails.whatsappUrl} /><input type="hidden" name="whatsappUsername" value={settings.contactDetails.whatsappUsername} /><input type="hidden" name="github" value={settings.socialLinks.github} /><input type="hidden" name="instagram" value={settings.socialLinks.instagram} /><input type="hidden" name="linkedin" value={settings.socialLinks.linkedin} /><input type="hidden" name="twitter" value={settings.socialLinks.twitter} /><input type="hidden" name="discord" value={settings.socialLinks.discord} /><input type="hidden" name="spotify" value={settings.socialLinks.spotify} /></>;

    return (
        <div className="space-y-3 sm:space-y-5">
            <header className="rounded-2xl border border-border bg-card p-4 sm:p-6">
                <div className="hidden items-center gap-2 text-xs font-medium text-muted-foreground sm:flex"><Settings2 className="size-4 text-violet-600 dark:text-violet-300" /> Settings</div>
                <h1 className="text-2xl font-semibold text-foreground sm:mt-2 sm:text-3xl">Site configuration</h1>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">Public site, page access and browser preferences.</p>
            </header>

            <div className="grid min-w-0 grid-cols-1 items-start gap-4 xl:grid-cols-[12rem_minmax(0,1fr)]">
                <div className="rounded-xl border border-border bg-card p-3 xl:sticky xl:top-5"><SettingsRail active={active} onChange={setActive} /></div>
                <div className="min-w-0 space-y-4">
                    <div className="min-w-0 rounded-xl border border-border bg-card">
                    <div className="border-b border-border px-4 py-4 sm:px-6">
                        <h2 className="text-lg font-semibold text-foreground">{currentSection?.label}</h2>
                        <p className="mt-0.5 text-sm text-muted-foreground">{currentSection?.hint}</p>
                    </div>
                    {active === 'workspace' ? <div className="p-4 sm:p-6"><AdminPreferences /></div> : null}
                    {active === 'workspace' ? null : active === 'access' ? (
                        <form action={updatePageAccessSettings} className="p-4 sm:p-6">
                            <section aria-label="Public routes">
                                <div className="divide-y divide-border rounded-xl border border-border">
                                    {(Object.keys(accessMeta) as AccessKey[]).map((key) => (
                                        <div key={key} className="admin-settings-access-row grid min-w-0 gap-3 p-3 sm:grid-cols-[minmax(0,1fr)_minmax(9rem,11rem)] sm:items-center sm:p-4">
                                            <div className="min-w-0">
                                                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                                                    <label htmlFor={`access-${key}`} className="text-sm font-semibold text-foreground">{accessMeta[key].title}</label>
                                                    <span className="font-mono text-xs text-muted-foreground">{accessMeta[key].path}</span>
                                                </div>
                                                <p id={`access-help-${key}`} className="mt-1 text-xs leading-5 text-muted-foreground">{accessMeta[key].description}</p>
                                            </div>
                                            <select id={`access-${key}`} name={`${key}Access`} aria-describedby={`access-help-${key}`} value={access[key]} className={fieldControl} onChange={(event) => setAccess((current) => ({ ...current, [key]: event.target.value as AccessValue }))}>
                                                {accessOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                                            </select>
                                        </div>
                                    ))}
                                </div>
                                <p className="mt-4 rounded-lg border border-amber-500/25 bg-amber-500/[0.07] p-3 text-xs leading-5 text-amber-900 dark:text-amber-200">Admin-only and disabled sections are removed from the public sitemap. Existing Store download grants stay independent.</p>
                            </section>
                            <div className="mt-6 flex justify-end border-t border-border pt-4"><SettingsSaveButton>Save page access</SettingsSaveButton></div>
                        </form>
                    ) : (
                        <form action={updateGeneralSettings} className="p-4 sm:p-6">
                            <input type="hidden" name="section" value={active} />
                            {generalFields}
                            {active === 'identity' ? <Panel title="Public identity" description="Core metadata used by the public layout and browser identity."><div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2"><label className="text-xs text-muted-foreground md:col-span-2">Site name<input value={settings.siteName} onChange={(event) => setTop('siteName', event.target.value)} className={input} /></label><label className="text-xs text-muted-foreground md:col-span-2">Site description<textarea rows={3} value={settings.siteDescription} onChange={(event) => setTop('siteDescription', event.target.value)} className={input} /></label><div className="min-w-0 md:col-span-2"><MediaPicker value={settings.faviconUrl} onChange={(value) => setTop('faviconUrl', value)} label="Favicon" initialKind="image" lockKind /><p className="mt-2 text-[10px] leading-4 text-muted-foreground">Square PNG, WebP, ICO or SVG. The default mark is used when empty.</p></div></div></Panel> : null}

                            {active === 'appearance' ? <Panel title="Appearance defaults" description="Visual defaults used when the visitor has no saved preference."><div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">{(['dark', 'light'] as const).map((theme) => { const selected = settings.defaultTheme === theme; return <button key={theme} type="button" aria-pressed={selected} onClick={() => setTop('defaultTheme', theme)} className={`overflow-hidden rounded-2xl border text-left transition ${selected ? 'border-violet-500/50 bg-violet-500/[0.08]' : 'border-border hover:border-violet-500/30'}`}><div className={`h-20 p-3 ${theme === 'dark' ? 'bg-[#060606]' : 'bg-[#efefe9]'}`}><div className={`flex items-center justify-between rounded-lg border px-2.5 py-2 ${theme === 'dark' ? 'border-white/10 bg-white/[0.035] text-white' : 'border-black/10 bg-white/55 text-black'}`}><span className="text-[9px] font-semibold">NecrotixLab</span><span className="size-2 rounded-full" style={{ background: accent }} /></div></div><div className="flex items-center justify-between px-3.5 py-3"><span className="text-xs font-semibold capitalize text-foreground">{theme === 'dark' ? 'Night' : 'Day'}</span>{selected ? <Check className="size-4 text-violet-700 dark:text-violet-300" /> : null}</div></button>; })}</div><div className="mt-6 grid min-w-0 grid-cols-1 gap-4 md:grid-cols-[minmax(0,1fr)_auto]"><label className="text-xs text-muted-foreground">Accent color<div className="mt-2 flex items-center gap-2 rounded-xl border border-border bg-background p-2"><input type="color" aria-label="Accent color picker" value={accent} onChange={(event) => setTop('accentColor', event.target.value)} className="size-9 cursor-pointer rounded-lg border-0 bg-transparent p-0" /><input value={settings.accentColor} onChange={(event) => setTop('accentColor', event.target.value)} placeholder="#d1ff4d" aria-label="Accent hex value" className="min-w-0 flex-1 bg-transparent px-2 text-sm text-foreground outline-none placeholder:text-muted-foreground" /></div></label><label className="flex min-h-[72px] items-center gap-3 rounded-xl border border-border bg-background px-4 text-xs text-muted-foreground"><input type="checkbox" checked={settings.allowDayMode} onChange={(event) => setTop('allowDayMode', event.target.checked)} className="size-4" /> Allow visitor theme toggle</label></div></Panel> : null}

                            {active === 'contact' ? <div className="space-y-8"><Panel title="Public contact details" description="Shown across public contact surfaces where supported."><div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2"><label className="text-xs text-muted-foreground">Public email<input type="email" value={settings.contactDetails.email} onChange={(event) => setContact('email', event.target.value)} className={input} /></label><label className="text-xs text-muted-foreground">Phone<input value={settings.contactDetails.phone} onChange={(event) => setContact('phone', event.target.value)} className={input} /></label><label className="text-xs text-muted-foreground">Location<input value={settings.contactDetails.location} onChange={(event) => setContact('location', event.target.value)} className={input} /></label><label className="text-xs text-muted-foreground">Website<input type="url" value={settings.contactDetails.website} onChange={(event) => setContact('website', event.target.value)} className={input} /></label></div></Panel><Panel title="Messaging banners" description="Shown beside the public contact form. If a WhatsApp chat link is not set, visitors can copy the username.">
                        <div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2">
                            <label className="text-xs text-muted-foreground">Viber chat link<input type="url" value={settings.contactDetails.viberUrl} onChange={(event) => setContact('viberUrl', event.target.value)} className={input} /></label>
                            <label className="text-xs text-muted-foreground">WhatsApp username<input value={settings.contactDetails.whatsappUsername} onChange={(event) => setContact('whatsappUsername', event.target.value)} className={input} /></label>
                            <label className="text-xs text-muted-foreground md:col-span-2">WhatsApp short link<input type="url" value={settings.contactDetails.whatsappUrl} onChange={(event) => setContact('whatsappUrl', event.target.value)} className={input} placeholder="https://wa.me/message/…" /></label>
                        </div>
                    </Panel><div className="border-t border-border pt-7"><Panel title="Contact form delivery" description="Private recipient for messages submitted through the public Contact form."><label className="block text-xs text-muted-foreground">Recipient email<input type="email" value={settings.contactDetails.formRecipientEmail} onChange={(event) => setContact('formRecipientEmail', event.target.value)} placeholder="inbox@example.com" className={input} /></label><div className="mt-4 rounded-xl border border-emerald-400/10 bg-emerald-400/[0.035] px-4 py-3 text-[10px] leading-5 text-emerald-800 dark:text-emerald-200">Bot protection remains enabled on the public form.</div></Panel></div></div> : null}

                            {active === 'social' ? <Panel title="Social profiles" description="Empty profiles stay hidden in public components that support them."><div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2">{([['GitHub','github'],['Instagram','instagram'],['LinkedIn','linkedin'],['X / Twitter','twitter'],['Discord','discord'],['Spotify','spotify']] as const).map(([label,key]) => <label key={key} className="text-xs text-muted-foreground">{label}<input type="url" value={settings.socialLinks[key]} onChange={(event) => setSocial(key, event.target.value)} className={input} /></label>)}</div></Panel> : null}

                            {active === 'regional' ? <Panel title="Regional defaults" description="Locale influences formatting and the IANA timezone drives local-time displays."><div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2"><label className="text-xs text-muted-foreground">Locale<input value={settings.locale} onChange={(event) => setTop('locale', event.target.value)} placeholder="en" className={input} /></label><label className="text-xs text-muted-foreground">Timezone<input value={settings.timezone} onChange={(event) => setTop('timezone', event.target.value)} placeholder="Europe/Sofia" className={input} /></label></div></Panel> : null}

                            <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4"><span className="text-[10px] text-muted-foreground">Changes are previewed locally until saved.</span><SettingsSaveButton>Save settings</SettingsSaveButton></div>
                        </form>
                    )}
                    </div>
                    {showPreview ? <details className="rounded-xl border border-border bg-card">
                        <summary className="cursor-pointer rounded-xl px-4 py-3 text-sm font-medium">Preview unsaved changes</summary>
                        <div className="px-3 pb-3"><PreviewFrame settings={settings} active={active} /></div>
                    </details> : null}
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-1 text-xs text-muted-foreground" aria-label="Related settings">
                        <span className="font-semibold">Related:</span>
                        <Link className="underline underline-offset-4" href="/admin/navigation">Navigation</Link>
                        <Link className="underline underline-offset-4" href="/admin/footer">Footer</Link>
                        <Link className="underline underline-offset-4" href="/admin/seo">SEO</Link>
                        <Link className="underline underline-offset-4" href="/admin/pwa">PWA App</Link>
                    </div>
                </div>
            </div>
        </div>
    );
}
