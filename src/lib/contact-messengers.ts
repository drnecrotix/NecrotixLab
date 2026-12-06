export type ContactMessengers = { viberUrl: string; whatsappUrl: string; whatsappUsername: string };

export const defaultContactMessengers: ContactMessengers = {
    viberUrl: 'https://viber.me/359895938809',
    whatsappUrl: 'https://wa.me/359895938809',
    whatsappUsername: '@dr.necrotix',
};

function parseLink(value: unknown): URL | null {
    if (typeof value !== 'string') return null;
    const raw = value.trim();
    if (!raw || raw.length > 2048 || [...raw].some(char => char.charCodeAt(0) < 33 || char.charCodeAt(0) === 127) || raw.includes('\\')) return null;
    try {
        const url = new URL(raw);
        return url.protocol === 'https:' && !url.username && !url.password && !url.port ? url : null;
    } catch {
        return null;
    }
}

function viberLink(value: unknown) {
    const url = parseLink(value);
    if (!url) return '';
    const isViberShort = url.hostname === 'viber.me' && /^\/[1-9]\d{6,14}\/?$/.test(url.pathname);
    const isViberBusiness = url.hostname === 'connect.viber.com' && /^\/business\/[0-9a-f-]{36}\/?$/i.test(url.pathname);
    return isViberShort || isViberBusiness ? url.href : '';
}

function whatsappLink(value: unknown) {
    const url = parseLink(value);
    if (!url) return '';
    const validShort = url.hostname === 'wa.me' && /^\/(?:[1-9]\d{6,14}|message\/[\w-]+)\/?$/.test(url.pathname);
    const validSend = url.hostname === 'api.whatsapp.com' && url.pathname === '/send'
        && /^[1-9]\d{6,14}$/.test(url.searchParams.get('phone') ?? '');
    return validShort || validSend ? url.href : '';
}

function whatsappUsername(value: unknown) {
    const username = typeof value === 'string' ? value.trim().replace(/^@/, '') : '';
    return /^(?=[\w.]{3,30}$)(?=.*[a-z])[a-z0-9_]+(?:\.[a-z0-9_]+)*$/i.test(username) ? '@' + username : '';
}

export function normalizeContactMessengers(value: Partial<ContactMessengers> & Record<string, unknown>): ContactMessengers {
    return {
        viberUrl: viberLink(value.viberUrl ?? defaultContactMessengers.viberUrl),
        whatsappUrl: whatsappLink(value.whatsappUrl ?? defaultContactMessengers.whatsappUrl),
        whatsappUsername: whatsappUsername(value.whatsappUsername ?? defaultContactMessengers.whatsappUsername),
    };
}

export function readContactMessengers(form: FormData, existing: ContactMessengers): ContactMessengers {
    const read = (key: keyof ContactMessengers, parse: (value: unknown) => string, error: string) => {
        if (!form.has(key)) return existing[key];
        const value = form.get(key);
        if (typeof value === 'string' && !value.trim()) return '';
        const result = parse(value);
        if (!result) throw new Error(error);
        return result;
    };
    return {
        viberUrl: read('viberUrl', viberLink, 'Use an HTTPS Viber chat or business link.'),
        whatsappUrl: read('whatsappUrl', whatsappLink, 'Use the WhatsApp app’s short link or an official Click to Chat link.'),
        whatsappUsername: read('whatsappUsername', whatsappUsername, 'Enter a valid WhatsApp username, for example @dr.necrotix.'),
    };
}
