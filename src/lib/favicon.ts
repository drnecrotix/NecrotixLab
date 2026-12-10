export const DEFAULT_FAVICON_ART = '/dr-necrotix-mark.svg';
export const FAVICON_FRAME_SIZES = [16, 32, 48] as const;
export const BROWSER_PNG_SIZE = 32;

const IMAGE_EXTENSION = /\.(?:png|jpe?g|webp|svg|ico)$/i;

export function localFaviconSource(value: string) {
    if (!value.startsWith('/') || value.startsWith('//')) return null;
    try {
        const name = decodeURIComponent(value.split(/[?#]/, 1)[0]);
        if (!IMAGE_EXTENSION.test(name) || /[\\%\u0000-\u0020\u007f]/.test(name)) return null;
        const parts = name.slice(1).split('/');
        if (parts.some(part => !part || part.startsWith('.'))) return null;
        // Only public root assets and the application's public media namespaces.
        if (parts.length > 1 && parts[0] !== 'uploads' && parts[0] !== 'media') return null;
        if (/^\/(?:favicon\.ico|favicon\.svg|browser-icon\.png)$/i.test(name)) return DEFAULT_FAVICON_ART;
        return name;
    } catch { return null; }
}

export function faviconSourceForSite(value: string, siteUrl: string) {
    try {
        const url = new URL(value);
        if (!url.username && !url.password && url.origin === new URL(siteUrl).origin) return url.pathname + url.search;
    } catch { /* Relative URLs are already paths. */ }
    return value;
}

function browserOnlyFavicon(value: string) {
    try {
        const url = new URL(value);
        if (url.protocol !== 'https:' || url.username || url.password || !IMAGE_EXTENSION.test(url.pathname)
            || /(?:^|\/)pwa(?:\/|$)/i.test(url.pathname)) return null;
        return url.href;
    } catch { return null; }
}

function stamp(value: string) {
    let n = 2166136261;
    for (let index = 0; index < value.length; index += 1) n = Math.imul(n ^ value.charCodeAt(index), 16777619);
    return (n >>> 0).toString(36);
}

export function browserFavicon(value: string, revision = '', siteUrl = '') {
    const source = faviconSourceForSite(value, siteUrl);
    const version = stamp(`browser-v2:${value}:${revision}`);
    const href = `/favicon.ico?v=${version}`;
    const fallback = { url: href, type: 'image/x-icon', sizes: '16x16 32x32 48x48' };
    const png = { url: `/browser-icon.png?v=${version}`, type: 'image/png', sizes: `${BROWSER_PNG_SIZE}x${BROWSER_PNG_SIZE}` };
    const external = browserOnlyFavicon(source);
    return {
        icon: external ? [fallback, png, { url: external }] : [fallback, png],
        shortcut: [fallback],
    };
}

export function packPngFavicon(frames: readonly { size: number; png: Uint8Array }[]) {
    const directorySize = 6 + frames.length * 16;
    const length = frames.reduce((total, frame) => total + frame.png.byteLength, directorySize);
    const bytes = new Uint8Array(length);
    const view = new DataView(bytes.buffer);
    view.setUint16(2, 1, true);
    view.setUint16(4, frames.length, true);
    let offset = directorySize;
    for (const [index, frame] of frames.entries()) {
        const start = 6 + index * 16;
        view.setUint8(start, frame.size);
        view.setUint8(start + 1, frame.size);
        view.setUint16(start + 4, 1, true);
        view.setUint16(start + 6, 32, true);
        view.setUint32(start + 8, frame.png.byteLength, true);
        view.setUint32(start + 12, offset, true);
        bytes.set(frame.png, offset);
        offset += frame.png.byteLength;
    }
    return bytes;
}
