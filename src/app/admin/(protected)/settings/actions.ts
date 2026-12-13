'use server';

import { revalidatePath } from 'next/cache';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { PAGE_ACCESS_CONFIG_SLUG, normalizeManagedPageAccessSettings } from '@/lib/page-access';
import { safeCmsMediaUrl } from '@/lib/sanitize-cms-html';
import { readContactMessengers } from '@/lib/contact-messengers';
import { defaultGeneralSiteSettings } from '@/lib/site-settings';
import type { SettingsSaveResult } from '@/lib/admin-settings-sections';

class InvalidSetting extends Error {
    constructor(message: string, readonly field?: string) { super(message); }
}

function field(form: FormData, key: string, max = 500) {
    const input = form.get(key);
    if (typeof input !== 'string') throw new InvalidSetting('A required field is missing. Reload the page and try again.', key);
    const value = input.trim();
    if (value.length > max) throw new InvalidSetting(`Use ${max} characters or fewer.`, key);
    return value;
}

function readUrl(form: FormData, key: string) {
    const value = field(form, key, 2048);
    if (!value) return '';
    try {
        const parsed = new URL(value);
        if (!['http:', 'https:'].includes(parsed.protocol) || parsed.username || parsed.password || /[\u0000-\u001f\u007f]/.test(value)) throw new Error();
        return parsed.toString();
    } catch { throw new InvalidSetting('Enter an HTTP or HTTPS address without embedded credentials.', key); }
}

function readEmail(form: FormData, key: string) {
    const value = field(form, key, 254);
    if (value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) throw new InvalidSetting('Enter a valid email address.', key);
    return value;
}

async function canManageSettings() {
    const session = await auth();
    return session?.user && ['OWNER', 'ADMIN'].includes(session.user.role);
}

function generalPatch(form: FormData) {
    switch (form.get('section')) {
        case 'identity': {
            const siteName = field(form, 'siteName', 120);
            if (!siteName) throw new InvalidSetting('Enter the site name.', 'siteName');
            const siteDescription = field(form, 'siteDescription');
            const favicon = field(form, 'faviconUrl', 2048);
            const faviconUrl = safeCmsMediaUrl(favicon);
            if (favicon && !faviconUrl) throw new InvalidSetting('Choose a valid favicon from the media library.', 'faviconUrl');
            return { siteName, siteDescription, faviconUrl: faviconUrl || null };
        }
        case 'appearance': {
            const defaultTheme = field(form, 'defaultTheme', 16);
            const accentColor = field(form, 'accentColor', 16);
            if (defaultTheme !== 'dark' && defaultTheme !== 'light') throw new InvalidSetting('Choose Night or Day.', 'defaultTheme');
            if (accentColor && !/^#[0-9a-fA-F]{6}$/.test(accentColor)) throw new InvalidSetting('Use a six-digit hex color, such as #d1ff4d.', 'accentColor');
            return { defaultTheme, allowDayMode: form.has('allowDayMode'), accentColor: accentColor || null };
        }
        case 'regional': {
            const locale = field(form, 'locale', 20).replaceAll('_', '-') || 'en';
            const timezone = field(form, 'timezone', 80) || 'Europe/Sofia';
            let canonicalLocale: string;
            try { canonicalLocale = Intl.getCanonicalLocales(locale)[0]; } catch { throw new InvalidSetting('Enter a locale such as bg or en-GB.', 'locale'); }
            if (!canonicalLocale) throw new InvalidSetting('Enter a locale such as bg or en-GB.', 'locale');
            try { new Intl.DateTimeFormat('en', { timeZone: timezone }); } catch { throw new InvalidSetting('Enter a timezone such as Europe/Sofia.', 'timezone'); }
            return { locale: canonicalLocale, timezone };
        }
        case 'contact': {
            for (const key of ['viberUrl', 'whatsappUrl', 'whatsappUsername']) field(form, key, 2048);
            let messengers;
            try { messengers = readContactMessengers(form, defaultGeneralSiteSettings.contactDetails); }
            catch (error) { throw new InvalidSetting(error instanceof Error ? error.message : 'Check the messaging links.'); }
            return { contactDetails: { ...messengers, email: readEmail(form, 'email'), formRecipientEmail: readEmail(form, 'formRecipientEmail'), phone: field(form, 'phone', 64), location: field(form, 'location', 160), website: readUrl(form, 'website') } };
        }
        case 'social':
            return { socialLinks: { github: readUrl(form, 'github'), instagram: readUrl(form, 'instagram'), linkedin: readUrl(form, 'linkedin'), twitter: readUrl(form, 'twitter'), discord: readUrl(form, 'discord'), spotify: readUrl(form, 'spotify') } };
        default:
            throw new InvalidSetting('Choose a valid settings section.');
    }
}

function saveError(error: unknown): SettingsSaveResult {
    if (error instanceof InvalidSetting) return { status: 'error', message: error.message, field: error.field };
    console.error('Unable to save admin settings', error);
    return { status: 'error', message: 'Could not save your changes. Try again.' };
}

export async function updateGeneralSettings(form: FormData): Promise<SettingsSaveResult> {
    try {
        if (!await canManageSettings()) return { status: 'error', message: 'You do not have permission to change site settings.' };
        const data = generalPatch(form);
        await prisma.siteSettings.upsert({ where: { id: 'default' }, create: { id: 'default', ...data }, update: data });
        revalidatePath('/', 'layout');
        revalidatePath('/contact');
        revalidatePath('/projects');
        revalidatePath('/blog');
        revalidatePath('/admin/settings');
        return { status: 'success', message: 'Settings saved.' };
    } catch (error) { return saveError(error); }
}

const managedPages = ['wiki', 'blog', 'gallery', 'store', 'projects', 'journey', 'resume', 'podcast'] as const;

export async function updatePageAccessSettings(form: FormData): Promise<SettingsSaveResult> {
    try {
        if (!await canManageSettings()) return { status: 'error', message: 'You do not have permission to change page availability.' };
        const values = Object.fromEntries(managedPages.map((key) => {
            const fieldName = `${key}Access`;
            const value = field(form, fieldName, 20);
            if (value !== 'PUBLIC' && value !== 'ADMIN_ONLY' && value !== 'DISABLED') throw new InvalidSetting('Select Public, Admin only or Off.', fieldName);
            return [key, value];
        }));
        const content = normalizeManagedPageAccessSettings(values);
        await prisma.page.upsert({
            where: { slug: PAGE_ACCESS_CONFIG_SLUG },
            create: { slug: PAGE_ACCESS_CONFIG_SLUG, title: 'Page access configuration', status: 'DRAFT', content },
            update: { content },
        });
        revalidatePath('/', 'layout');
        for (const route of ['/wiki', '/blog', '/gallery', '/store', '/projects', '/journey', '/experience', '/resume', '/podcast']) revalidatePath(route, 'layout');
        revalidatePath('/admin/podcast');
        revalidatePath('/api/navigation');
        revalidatePath('/sitemap.xml');
        revalidatePath('/admin/settings');
        return { status: 'success', message: 'Page access saved.' };
    } catch (error) { return saveError(error); }
}
