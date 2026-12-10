const paragraphTags = new Set([
    'ADDRESS', 'ARTICLE', 'BLOCKQUOTE', 'DIV', 'FIGCAPTION', 'FIGURE', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6',
    'OL', 'P', 'SECTION', 'TABLE', 'UL',
]);

/** Use a detached template so sharing reads the published body, not the surrounding UI. */
export function journalHtmlToText(html: string): string {
    if (!html.trim()) return '';
    const template = document.createElement('template');
    template.innerHTML = html;

    function read(node: Node): string {
        if (node.nodeType === Node.TEXT_NODE) return (node.textContent ?? '').replace(/[\t\n\r\f ]+/g, ' ');
        if (node.nodeType !== Node.ELEMENT_NODE && node.nodeType !== Node.DOCUMENT_FRAGMENT_NODE) return '';
        const tag = node.nodeName;
        if (['SCRIPT', 'STYLE', 'TEMPLATE', 'NOSCRIPT', 'SVG', 'IMG'].includes(tag)) return '';
        if (tag === 'BR') return '\n';
        if (tag === 'HR') return '\n\n';
        const content = Array.from(node.childNodes, read).join('');
        if (tag === 'LI') return `\n• ${content.trim()}\n`;
        if (tag === 'TR') return `\n${content.trim()}\n`;
        if (tag === 'TD' || tag === 'TH') return `${content.trim()}\t`;
        if (tag === 'PRE') return `\n\n${node.textContent ?? ''}\n\n`;
        return paragraphTags.has(tag) ? `\n\n${content}\n\n` : content;
    }

    return read(template.content).replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

export function formatJournalClipboard(title: string, body: string, author: string): string {
    const signature = author.replace(/\s+/g, ' ').trim();
    return [title.trim(), body.replace(/\r\n?/g, '\n').trim(), signature ? `— ${signature}` : '']
        .filter(Boolean)
        .join('\n\n');
}
