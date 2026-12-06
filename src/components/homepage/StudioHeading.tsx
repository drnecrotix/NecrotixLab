import styles from './StudioHeading.module.css';

export type StudioHeadingTone = 'projects' | 'journal' | 'practice';

const strokes: Record<StudioHeadingTone, string> = {
    projects: 'M3 9.5c18-4 36-4 55-5.3 13-1 35-.4 49 .4l23 1.5-33 2M8 11l29-1.6',
    journal: 'M3 8c14 1 32-2.6 50-2.8 23-.3 48 1.7 73 .6l-24 2.4M16 11.6l48-1.7 11 1',
    practice: 'M3 9c16-2.6 48-5.2 71-4.1l52 1.5-20 1.3M7 11.8l17-1.5 31 .2',
};

export function StudioHeading({ id, title, tone }: { id: string; title: string; tone: StudioHeadingTone }) {
    return <h2 id={id} className={styles.title} data-studio-title={tone}>
        <span>{title}</span>
        <svg viewBox="0 0 134 16" aria-hidden="true" focusable="false" className={styles.mark}>
            <path d="M5 10c17-2.1 36-3.1 56-3.5 20-.4 45 .5 65 1.4" className={styles.wash} />
            <path d={strokes[tone]} className={styles.ink} />
        </svg>
    </h2>;
}
