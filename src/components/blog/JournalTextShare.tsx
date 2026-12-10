'use client';

import { useId, useRef, useState } from 'react';
import { Clipboard, X } from 'lucide-react';
import { formatJournalClipboard, journalHtmlToText } from '@/lib/journal-clipboard';

type Props = {
    title: string;
    text: string;
    html: string;
    author: string;
    poetry: boolean;
    locale: 'bg' | 'en';
};

export function JournalTextShare({ title, text, html, author, poetry, locale }: Props) {
    const dialog = useRef<HTMLDialogElement>(null);
    const trigger = useRef<HTMLButtonElement>(null);
    const headingId = useId();
    const authorId = useId();
    const previewId = useId();
    const [signature, setSignature] = useState(author);
    const [body, setBody] = useState('');
    const [status, setStatus] = useState<'idle' | 'copying' | 'copied' | 'manual'>('idle');
    const bg = locale === 'bg';
    const label = bg ? 'Копирай текст' : 'Copy text';
    const output = formatJournalClipboard(title, body, signature);

    function open() {
        const element = dialog.current;
        if (!element || element.open) return;
        setSignature(author);
        setBody(poetry ? text : journalHtmlToText(html) || text);
        setStatus('idle');
        element.showModal();
    }

    async function copy() {
        setStatus('copying');
        try {
            await navigator.clipboard.writeText(output);
            setStatus('copied');
        } catch {
            setStatus('manual');
        }
    }

    return <>
        <button ref={trigger} type="button" onClick={open} className="flex min-h-11 items-center gap-2 rounded-lg px-3 text-left text-sm hover:bg-foreground/5 focus-visible:outline focus-visible:outline-2">
            <Clipboard aria-hidden="true" className="size-4 shrink-0" />{label}
        </button>
        <dialog ref={dialog} onClose={() => trigger.current?.focus()} aria-labelledby={headingId} data-watermark-ignore="true" className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%_-_2rem)] max-w-md overflow-y-auto rounded-2xl border border-foreground/15 bg-background p-4 text-foreground backdrop:bg-black/75 sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-3">
                <h2 id={headingId} className="text-xl font-semibold">{label}</h2>
                <button autoFocus type="button" aria-label={bg ? 'Затвори' : 'Close'} onClick={() => dialog.current?.close()} className="grid size-11 shrink-0 place-items-center rounded-full border border-foreground/20 focus-visible:outline focus-visible:outline-2">
                    <X aria-hidden="true" className="size-5" />
                </button>
            </div>
            <p className="text-sm leading-6 text-muted-foreground">{bg ? 'Копира заглавието и целия текст със запазени абзаци и нови редове.' : 'Copies the title and full text, preserving paragraphs and line breaks.'}</p>
            <div className="mt-4">
                <label htmlFor={authorId} className="block text-sm font-medium">{bg ? 'Автор (подпис по избор)' : 'Author (optional signature)'}</label>
                <input id={authorId} value={signature} maxLength={150} disabled={status === 'copying'} onChange={(event) => { setSignature(event.target.value); setStatus('idle'); }} className="mt-2 min-h-11 w-full rounded-lg border border-foreground/20 bg-background px-3 text-base focus-visible:outline focus-visible:outline-2" />
            </div>
            <div className="mt-4">
                <label htmlFor={previewId} className="block text-sm font-medium">{bg ? 'Текст за копиране' : 'Text to copy'}</label>
                <textarea id={previewId} value={output} readOnly rows={5} className="mt-2 block max-h-[28dvh] min-h-20 w-full resize-y rounded-lg border border-foreground/15 bg-foreground/[0.03] p-3 text-base leading-6 focus-visible:outline focus-visible:outline-2 sm:text-sm" />
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3">
                <button type="button" disabled={status === 'copying' || !output} onClick={() => void copy()} className="min-h-11 rounded-lg bg-foreground px-4 text-sm font-semibold text-background focus-visible:outline focus-visible:outline-2 disabled:opacity-50">
                    {bg ? 'Копирай в клипборда' : 'Copy to clipboard'}
                </button>
                <span role="status" className="text-sm text-muted-foreground">
                    {status === 'copied' ? (bg ? 'Текстът е копиран.' : 'Text copied.') : null}
                </span>
            </div>
            {status === 'manual' && <p role="alert" className="mt-3 text-sm leading-5 text-muted-foreground">
                {bg ? 'Браузърът не разреши автоматично копиране. Маркирай текста в полето и го копирай ръчно.' : 'The browser blocked automatic copying. Select the text above and copy it manually.'}
            </p>}
        </dialog>
    </>;
}
