import Link from 'next/link';
import { StudioHeading } from './StudioHeading';
import styles from './LandingTools.module.css';

export const LANDING_TOOL_SLUGS = ['gcode-editor', 'dxf-inspector', 'exif-tool'] as const;

const copy = {
    bg: {
        heading: 'Инструменти',
        intro: 'Изпробвай инструментите на NecrotixLab директно в браузъра.',
        all: 'Всички инструменти',
        'gcode-editor': { label: 'Симулирай G-code', description: 'Виж траекторията на инструмента преди обработка.' },
        'dxf-inspector': { label: 'Прегледай DXF', description: 'Отвори чертежа и провери геометрията му.' },
        'exif-tool': { label: 'Провери EXIF на снимка', description: 'Виж запазените данни за камерата и настройките при заснемане.' },
    },
    en: {
        heading: 'Tools',
        intro: 'Try the tools built for NecrotixLab directly in your browser.',
        all: 'All tools',
        'gcode-editor': { label: 'Simulate G-code', description: 'Preview the toolpath before machining.' },
        'dxf-inspector': { label: 'Inspect a DXF', description: 'Open a drawing and check its geometry.' },
        'exif-tool': { label: 'Check a photo’s EXIF', description: 'Read the camera details and settings saved with the photo.' },
    },
};

export function LandingTools({ locale, enabledToolSlugs }: { locale: string; enabledToolSlugs: readonly string[] }) {
    const t = locale === 'bg' ? copy.bg : copy.en;
    const tools = LANDING_TOOL_SLUGS.filter(slug => enabledToolSlugs.includes(slug));
    if (!tools.length) return null;

    return <div className={styles.bench} data-landing-tools>
        <header className={styles.intro}>
            <StudioHeading id="home-tools-title" title={t.heading} tone="practice" />
            <p>{t.intro}</p>
        </header>
        <div className={styles.index}>
            <ul className={styles.ledger} role="list">
                {tools.map(slug => <li key={slug}>
                    <Link href={`/tools/${slug}`} className={styles.entry}>
                        <span className={styles.label}>{t[slug].label}</span>
                        <span>{t[slug].description}</span>
                    </Link>
                </li>)}
            </ul>
            <Link href="/tools" className={styles.catalog}>{t.all}</Link>
        </div>
    </div>;
}
