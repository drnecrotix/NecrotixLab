import sharp from 'sharp';
import type { ContentWatermarkSettings, ContentWatermarkSize } from './content-watermark';

function watermarkSvg(text: string, imageWidth: number, opacity: number, size: ContentWatermarkSize) {
    const scale = size === 'medium' ? 0.024 : 0.02;
    const fontSize = Math.max(size === 'medium' ? 15 : 12, Math.min(size === 'medium' ? 38 : 30, Math.round(imageWidth * scale)));
    const horizontalPadding = Math.round(fontSize * 0.8);
    const verticalPadding = Math.round(fontSize * 0.4);
    const letterSpacing = fontSize * 0.08;
    const label = `© ${text}`;
    const estimatedTextWidth = label.length * fontSize * 0.61 + Math.max(0, label.length - 1) * letterSpacing;
    const width = Math.min(Math.round(imageWidth * 0.68), Math.ceil(estimatedTextWidth + horizontalPadding * 2));
    const height = Math.ceil(fontSize * 1.2 + verticalPadding * 2);
    const safeText = text.replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[character]!);
    const input = Buffer.from(`<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg"><g opacity="${opacity}"><rect width="100%" height="100%" rx="${Math.round(fontSize * 0.6)}" fill="rgba(0,0,0,0.34)"/><text x="${horizontalPadding}" y="${verticalPadding + fontSize * 0.92}" font-family="Arial, sans-serif" font-size="${fontSize}" font-weight="500" letter-spacing="${letterSpacing}" fill="white">© ${safeText}</text></g></svg>`);
    return { input, width, height };
}

export async function renderWatermarkedWebp(source: Buffer, targetWidth: number, settings: ContentWatermarkSettings) {
    const pipeline = sharp(source, { animated: false }).rotate();
    const metadata = await pipeline.metadata();
    const swapsDimensions = [5, 6, 7, 8].includes(metadata.orientation ?? 1);
    const sourceWidth = Math.max(1, (swapsDimensions ? metadata.height : metadata.width) ?? 1200);
    const sourceHeight = Math.max(1, (swapsDimensions ? metadata.width : metadata.height) ?? 630);
    const width = Math.min(sourceWidth, targetWidth);
    const height = Math.max(1, Math.round(sourceHeight * width / sourceWidth));
    pipeline.resize({ width, withoutEnlargement: true });
    let rendered = pipeline;

    if (settings.enabled && settings.renderMode === 'pixel') {
        const overlay = watermarkSvg(settings.text, width, settings.opacity, settings.size);
        const inset = Math.max(8, Math.round(width * 0.0125));
        const left = settings.position.endsWith('left') ? inset : Math.max(0, width - overlay.width - inset);
        const top = settings.position.startsWith('top') ? inset : Math.max(0, height - overlay.height - inset);
        rendered = pipeline.composite([{ input: overlay.input, left, top }]);
    }

    return rendered.webp({ quality: 88, effort: 4 }).toBuffer();
}
