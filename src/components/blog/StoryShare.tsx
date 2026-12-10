'use client';

import { useEffect, useRef, useState } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { journalHtmlToText } from '@/lib/journal-clipboard';

type Props = { title: string; excerpt: string | null; text: string; html: string; image: string | null; author: string; locale: 'en' | 'bg' };

function lines(ctx: CanvasRenderingContext2D, text: string, width: number, limit: number) {
    const result: string[] = [];
    // Wrap whole words, preserving paragraph/poetry line breaks.
    for (const paragraph of text.replace(/\r\n?/g, '\n').trim().split('\n')) {
        let line = '';
        for (const word of paragraph.trim().split(/\s+/).filter(Boolean)) {
            const candidate = line ? line + ' ' + word : word;
            if (line && ctx.measureText(candidate).width > width) {
                result.push(line);
                line = word;
            } else {
                line = candidate;
            }
        }
        result.push(line);
    }
    const visible = result.slice(0, limit);
    if (result.length > limit && visible.length) {
        const words = visible[visible.length - 1].split(/\s+/);
        while (words.length > 1 && ctx.measureText(words.join(' ') + '…').width > width) words.pop();
        visible[visible.length - 1] = words.join(' ') + '…';
    }
    return visible;
}

type StoryLayout = 'photo' | 'compact' | 'text' | 'editorial';

const WIDTH = 1080;
const HEIGHT = 1920;
const STICKER_ZONE = { left: 90, top: 1515, width: 540, height: 125 };

// Only the dashed placement guide is preview-only; the artwork includes a static CTA.
const stickerGuide = {
    left: `${100 * STICKER_ZONE.left / WIDTH}%`,
    top: `${100 * STICKER_ZONE.top / HEIGHT}%`,
    width: `${100 * STICKER_ZONE.width / WIDTH}%`,
    height: `${100 * STICKER_ZONE.height / HEIGHT}%`,
};

function loadStoryPhoto(src: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const image = new Image();
        image.crossOrigin = 'anonymous';
        const timer = window.setTimeout(() => {
            image.onload = null;
            image.onerror = null;
            image.src = '';
            reject(new Error('Image timeout'));
        }, 15000);
        image.onload = () => { clearTimeout(timer); resolve(image); };
        image.onerror = () => { clearTimeout(timer); reject(new Error('Image unavailable')); };
        image.src = src;
    });
}

const storyLinkLabel = (locale: Props['locale']) => locale === 'bg' ? 'ПРОЧЕТИ ПУБЛИКАЦИЯТА' : 'READ THE ARTICLE';

function softenLowerHalf(ctx: CanvasRenderingContext2D) {
    // Scale a small copy back up for a smooth blur, including on browsers without Canvas filters.
    const soft = document.createElement('canvas');
    soft.width = 36;
    soft.height = 64;
    const small = soft.getContext('2d');
    const layer = document.createElement('canvas');
    layer.width = WIDTH;
    layer.height = HEIGHT;
    const blur = layer.getContext('2d');
    if (!small || !blur) return;

    small.imageSmoothingQuality = 'high';
    small.drawImage(ctx.canvas, 0, 0, soft.width, soft.height);
    blur.imageSmoothingQuality = 'high';
    if ('filter' in blur) blur.filter = 'blur(14px)';
    blur.drawImage(soft, -26, -26, WIDTH + 52, HEIGHT + 52);
    if ('filter' in blur) blur.filter = 'none';
    blur.globalCompositeOperation = 'destination-in';
    const fade = blur.createLinearGradient(0, 0, 0, HEIGHT);
    fade.addColorStop(0.47, 'rgba(0,0,0,0)');
    fade.addColorStop(0.59, 'rgba(0,0,0,0.50)');
    fade.addColorStop(0.76, '#000');
    blur.fillStyle = fade;
    blur.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.drawImage(layer, 0, 0);
}

function drawEditorialStory(ctx: CanvasRenderingContext2D, image: HTMLImageElement, props: Props) {
    // Use the publication image as the entire background, with a centered crop.
    const scale = Math.max(WIDTH / image.naturalWidth, HEIGHT / image.naturalHeight);
    const width = scale * image.naturalWidth;
    const height = scale * image.naturalHeight;
    ctx.drawImage(image, (WIDTH - width) / 2, (HEIGHT - height) / 2, width, height);

    softenLowerHalf(ctx);

    const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    gradient.addColorStop(0, 'rgba(8,7,10,0.02)');
    gradient.addColorStop(0.42, 'rgba(8,7,10,0.06)');
    gradient.addColorStop(0.55, 'rgba(8,7,10,0.35)');
    gradient.addColorStop(0.70, 'rgba(8,7,10,0.76)');
    gradient.addColorStop(0.85, 'rgba(8,7,10,0.91)');
    gradient.addColorStop(1, 'rgba(8,7,10,0.98)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const x = STICKER_ZONE.left;
    const availableWidth = WIDTH - 2 * x;
    const quoteValue = (props.excerpt?.trim() || props.text.trim() || journalHtmlToText(props.html))
        .replace(/\s+/g, ' ')
        .trim();
    ctx.textBaseline = 'top';
    ctx.font = '44px Georgia, serif';
    const quote = quoteValue ? lines(ctx, quoteValue, availableWidth, 2) : [];
    const siteY = 1438;
    const quoteY = siteY - 38 - quote.length * 52;
    const titleEnd = quote.length ? quoteY - 35 : siteY - 45;

    ctx.font = '78px Georgia, serif';
    let title = lines(ctx, props.title, availableWidth, 3);
    let titleStep = 82;
    if (title.length === 3) {
        ctx.font = '62px Georgia, serif';
        title = lines(ctx, props.title, availableWidth, 3);
        titleStep = 64;
    }
    const titleY = titleEnd - title.length * titleStep;
    ctx.fillStyle = '#fffdfb';
    title.forEach((value, index) => ctx.fillText(value, x, titleY + index * titleStep, availableWidth));

    ctx.font = '44px Georgia, serif';
    ctx.fillStyle = '#f1ecef';
    quote.forEach((value, index) => ctx.fillText(value, x, quoteY + index * 52, availableWidth));

    ctx.font = '600 30px sans-serif';
    ctx.fillStyle = '#f1ecef';
    ctx.fillText('NecrotixLab.com', x, siteY, availableWidth);

    const { left, top, width: stickerWidth, height: stickerHeight } = STICKER_ZONE;
    ctx.fillStyle = 'rgba(15,14,17,0.92)';
    ctx.beginPath();
    ctx.roundRect(left + 8, top + 8, stickerWidth - 16, stickerHeight - 16, 16);
    ctx.fill();
    ctx.strokeStyle = '#f9f6f7';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.save();
    ctx.translate(left + 56, top + stickerHeight / 2);
    ctx.rotate(-Math.PI / 4);
    for (const center of [-12, 12]) {
        ctx.beginPath();
        ctx.roundRect(center - 14, -9, 28, 18, 8);
        ctx.stroke();
    }
    ctx.restore();
    ctx.font = '650 40px sans-serif';
    ctx.fillStyle = '#fffdfb';
    ctx.textBaseline = 'middle';
    ctx.fillText(storyLinkLabel(props.locale), left + 103, top + stickerHeight / 2, stickerWidth - 130);
}

async function drawClassicStory(ctx: CanvasRenderingContext2D, props: Props, layout: Exclude<StoryLayout, 'editorial'>) {
    ctx.fillStyle = '#0c0a12';
    ctx.fillRect(0, 0, 1080, 1920);
    const glow = ctx.createLinearGradient(0, 0, 1080, 1920);
    glow.addColorStop(0, '#332044');
    glow.addColorStop(0.55, '#14101e');
    glow.addColorStop(1, '#21101e');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 1080, 1920);
    ctx.fillStyle = '#e6b8ff';
    ctx.font = '500 26px sans-serif';
    ctx.fillText('Dr. Necrotix / Journal', 90, 220);
    const withImage = layout !== 'text' && Boolean(props.image);
    const imageHeight = layout === 'compact' ? 420 : 660;
    if (withImage) {
        const picture = await loadStoryPhoto(props.image!);
        // Contain the full image so existing embedded watermarks are retained.
        const scale = Math.min(900 / picture.naturalWidth, imageHeight / picture.naturalHeight);
        const width = picture.naturalWidth * scale;
        const height = picture.naturalHeight * scale;
        const x = 90 + (900 - width) / 2;
        const top = 290 + (imageHeight - height) / 2;
        const radius = Math.min(24, width / 2, height / 2);
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(x + radius, top);
        ctx.lineTo(x + width - radius, top);
        ctx.quadraticCurveTo(x + width, top, x + width, top + radius);
        ctx.lineTo(x + width, top + height - radius);
        ctx.quadraticCurveTo(x + width, top + height, x + width - radius, top + height);
        ctx.lineTo(x + radius, top + height);
        ctx.quadraticCurveTo(x, top + height, x, top + height - radius);
        ctx.lineTo(x, top + radius);
        ctx.quadraticCurveTo(x, top, x + radius, top);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(picture, x, top, width, height);
        ctx.restore();
    }
    let y = withImage ? 290 + imageHeight + 70 : 330;
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 66px sans-serif';
    const titleLines = lines(ctx, props.title, 900, 3);
    for (const line of titleLines) { ctx.fillText(line, 90, y, 900); y += 78; }
    y += 35;
    const documentText = new DOMParser().parseFromString(props.html, 'text/html');
    documentText.querySelectorAll('script, style').forEach((element) => element.remove());
    documentText.querySelectorAll('br').forEach((element) => element.replaceWith('\n'));
    documentText.querySelectorAll('p, div, li, h1, h2, h3, blockquote').forEach((element) => element.append('\n'));
    const body = props.excerpt?.trim() || props.text || documentText.body.textContent || '';
    ctx.font = '400 38px sans-serif';
    ctx.fillStyle = '#d7cddd';
    const maxLines = Math.max(1, Math.floor((1650 - y) / 53));
    for (const line of lines(ctx, body, 900, maxLines)) { ctx.fillText(line, 90, y, 900); y += 53; }
    ctx.fillStyle = '#e6ddec';
    ctx.font = '500 32px sans-serif';
    ctx.fillText('NecrotixLab.com', 90, 1720, 900);
}

async function makeStory(props: Props, layout: StoryLayout): Promise<Blob> {
    const canvas = document.createElement('canvas');
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable');

    if (layout === 'editorial') {
        if (!props.image) throw new Error('Image unavailable');
        drawEditorialStory(ctx, await loadStoryPhoto(props.image), props);
    } else {
        await drawClassicStory(ctx, props, layout);
    }
    return new Promise((resolve, reject) => {
        canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('PNG unavailable')), 'image/png');
    });
}

export function StoryShare(props: Props & { onClose?: () => void }) {
    const dialog = useRef<HTMLDialogElement>(null);
    const [layout, setLayout] = useState<StoryLayout>('photo');
    const [open, setOpen] = useState(false);
    const [ready, setReady] = useState<{ file: File; url: string; articleUrl: string } | null>(null);
    const [error, setError] = useState('');
    const [sharing, setSharing] = useState(false);
    const [linkCopied, setLinkCopied] = useState(false);
    const bg = props.locale === 'bg';
    const label = bg ? 'Сподели като стори' : 'Share as story';
    const { title, excerpt, text, html, image, author, locale } = props;

    useEffect(() => {
        if (!open) return;
        const element = dialog.current;
        element?.showModal();
        const previous = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            element?.close();
            document.body.style.overflow = previous;
        };
    }, [open]);

    useEffect(() => {
        if (!open) return;
        let cancelled = false;
        let url: string | undefined;
        setReady(null);
        setError('');
        void makeStory({ title, excerpt, text, html, image, author, locale }, layout).then((blob) => {
            if (cancelled) return;
            url = URL.createObjectURL(blob);
            setReady({ file: new File([blob], 'necrotixlab-story.png', { type: 'image/png' }), url, articleUrl: window.location.href });
        }).catch(() => {
            if (!cancelled) setError(locale === 'bg'
                ? 'Изображението не може да бъде подготвено. Опитай отново или сподели линка.'
                : 'Could not prepare the image. Try again or share the link.');
        });
        return () => {
            cancelled = true;
            if (url) URL.revokeObjectURL(url);
        };
    }, [open, title, excerpt, text, html, image, author, locale, layout]);

    const share = async () => {
        if (!ready || sharing) return;
        setSharing(true);
        setError('');
        try {
            // File is prepared before this click to preserve transient user activation.
            if (!navigator.canShare?.({ files: [ready.file] }) || !navigator.share) {
                setError(bg ? 'Изтегли PNG и го добави към стори от галерията.' : 'Download the PNG and add it to a story from your gallery.');
                return;
            }
            await navigator.share({ files: [ready.file] });
        } catch (reason) {
            if (!(reason instanceof DOMException && reason.name === 'AbortError')) {
                setError(bg ? 'Споделянето не успя. Можеш да изтеглиш PNG.' : 'Sharing failed. You can download the PNG instead.');
            }
        } finally {
            setSharing(false);
        }
    };

    const copyStickerLink = async () => {
        try {
            await navigator.clipboard.writeText(ready?.articleUrl ?? window.location.href);
            setLinkCopied(true);
        } catch {
            setError(bg ? 'Копирай адреса от браузъра.' : 'Copy the address from your browser.');
        }
    };

    return <>
        <button type="button" onClick={() => { setReady(null); setError(''); setLinkCopied(false); setOpen(true); }} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-fuchsia-500/25 px-3 text-xs text-foreground transition hover:bg-fuchsia-500/10 focus-visible:outline focus-visible:outline-2">
            <ImagePlus aria-hidden="true" className="size-4" />{label}
        </button>
        <dialog ref={dialog} onClose={props.onClose} onCancel={() => setOpen(false)} aria-label={label} className="fixed inset-0 m-auto max-h-[92dvh] w-[calc(100%_-_2rem)] max-w-md overflow-y-auto rounded-2xl border border-foreground/15 bg-background p-5 text-foreground backdrop:bg-black/80" data-watermark-ignore="true">
            <div className="mb-4 flex items-center justify-between gap-3">
                <h2 className="text-lg font-semibold">{label}</h2>
                <button autoFocus type="button" aria-label={bg ? 'Затвори' : 'Close'} onClick={() => setOpen(false)} className="grid size-11 shrink-0 place-items-center rounded-full border border-foreground/20"><X aria-hidden="true" className="size-5" /></button>
            </div>
            <fieldset className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4" disabled={sharing}>
                <legend className="sr-only">{bg ? 'Оформление' : 'Layout'}</legend>
                {([{ value: 'photo', label: bg ? 'Снимка' : 'Image' }, { value: 'compact', label: bg ? 'Компактно' : 'Compact' }, { value: 'editorial', label: bg ? 'Фотофон' : 'Photo backdrop' }, { value: 'text', label: bg ? 'Текст' : 'Text' }] as const).map((option) => (
                    <label key={option.value} className="min-w-0">
                        <input className="peer sr-only" type="radio" name="story-layout" value={option.value} checked={layout === option.value} disabled={option.value !== 'text' && !image} onChange={() => { setReady(null); setError(''); setLayout(option.value); }} />
                        <span className="flex min-h-20 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-foreground/15 bg-foreground/[0.025] p-2 text-center text-xs text-muted-foreground transition-colors peer-checked:border-fuchsia-400/70 peer-checked:bg-fuchsia-500/10 peer-checked:text-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-fuchsia-400 peer-disabled:cursor-not-allowed peer-disabled:opacity-35">
                            <span aria-hidden="true" className={`relative flex h-10 w-6 flex-col gap-0.5 overflow-hidden rounded border border-current/40 p-0.5 ${option.value === 'editorial' ? 'justify-end bg-gradient-to-t from-current/10 to-current/30' : ''}`}>
                                {option.value !== 'text' && option.value !== 'editorial' && <span className={option.value === 'photo' ? 'h-5 rounded-sm bg-current opacity-40' : 'h-2.5 rounded-sm bg-current opacity-40'} />}
                                <span className="h-0.5 w-full bg-current opacity-70" />
                                <span className="h-0.5 w-full bg-current opacity-40" />
                                <span className="h-0.5 w-2/3 bg-current opacity-40" />
                                {option.value !== 'photo' && <span className="h-0.5 w-full bg-current opacity-40" />}
                            </span>
                            {option.label}
                        </span>
                    </label>
                ))}
            </fieldset>
            {ready ? (
                <div className="text-center">
                    <div className="relative inline-block max-w-full align-middle">
                        <img src={ready.url} alt={bg ? 'Преглед на стори картичката' : 'Story card preview'} width={WIDTH} height={HEIGHT} className="block max-h-[48dvh] w-auto max-w-full rounded-lg" />
                        {layout === 'editorial' && <a data-story-sticker-guide href={ready.articleUrl} target="_blank" rel="noopener noreferrer" aria-label={storyLinkLabel(locale)} style={stickerGuide} className="absolute rounded border border-dashed border-white/60 hover:border-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white" />}
                    </div>
                    {layout === 'editorial' && <p className="mx-auto mt-2 max-w-xs text-xs leading-5 text-muted-foreground">
                        {bg ? 'Линкът работи в прегледа. В Instagram сложи стикера с линка върху надписа в PNG.' : 'The link works in this preview. In Instagram, place your Link sticker over the label in the PNG.'}
                    </p>}
                </div>
            ) : !error ? <p role="status" className="py-12 text-center">{bg ? 'Подготвяне на картичката…' : 'Preparing your story…'}</p> : null}
            {error && <p role="alert" className="mt-3 text-sm text-rose-500">{error}</p>}
            <button type="button" onClick={() => void copyStickerLink()} className="mt-3 min-h-11 text-sm underline">{linkCopied ? (bg ? 'Линкът е копиран' : 'Link copied') : (bg ? 'Копирай линк за стикер' : 'Copy link for sticker')}</button>
            <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" disabled={!ready || sharing} onClick={() => void share()} className="min-h-11 rounded-lg bg-foreground px-4 text-sm text-background disabled:opacity-40">{bg ? 'Сподели изображението' : 'Share image'}</button>
                {ready && <a href={ready.url} download="necrotixlab-story.png" className="inline-flex min-h-11 items-center rounded-lg border border-foreground/20 px-4 text-sm">{bg ? 'Изтегли PNG' : 'Download PNG'}</a>}
            </div>
        </dialog>
    </>;
}
