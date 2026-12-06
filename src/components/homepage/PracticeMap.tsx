import Link from 'next/link';
import { ArrowUpRight, Braces, DraftingCompass, Library, PanelsTopLeft } from 'lucide-react';
import styles from './PracticeMap.module.css';

type PracticeKind = 'services' | 'lab' | 'engineering' | 'wiki';
type PracticeEntry = { href: string; label: string; kind: PracticeKind };

const channels = {
    services: { code: '01', x: 61, y: 66, path: 'M 180,112 H 138 L 92,66 H 61', icon: PanelsTopLeft },
    lab: { code: '02', x: 290, y: 48, path: 'M 180,112 V 82 L 214,48 H 290', icon: Braces },
    engineering: { code: '03', x: 283, y: 161, path: 'M 180,112 H 234 L 283,161', icon: DraftingCompass },
    wiki: { code: '04', x: 75, y: 172, path: 'M 180,112 V 139 L 147,172 H 75', icon: Library },
};

const copy = {
    bg: {
        eyebrow: 'Техническа карта', index: 'Направления',
        services: 'Уебсайтове, дигитални продукти и работа с клиенти.',
        lab: 'Уеб инструменти за файлове, данни и технически задачи.',
        engineering: 'CAD чертежи, CNC програмиране и работа с G-code.',
        wiki: 'Документация, бележки и контекст за работата ми.',
    },
    en: {
        eyebrow: 'Practice map', index: 'Areas of work',
        services: 'Websites, digital products and client collaborations.',
        lab: 'Web tools for files, data and technical tasks.',
        engineering: 'CAD drawings, CNC programming and G-code.',
        wiki: 'Documentation, notes and background on my work.',
    },
};

export function PracticeMap({ entries, locale }: { entries: PracticeEntry[]; locale: string }) {
    if (!entries.length) return null;
    const t = locale === 'bg' ? copy.bg : copy.en;

    return <div className={styles.board} data-practice-map>
        <div className={styles.diagram} aria-hidden="true">
            <div className={styles.diagramTop}><span>{t.eyebrow}</span><span>NL / LAB</span></div>
            <svg viewBox="0 0 360 224" fill="none" focusable="false">
                <path className={styles.grid} d="M37 33H323V191H37ZM37 112H323M180 33V191" />
                <circle className={styles.grid} cx="180" cy="112" r="52" strokeDasharray="2 5" />
                <g className={styles.hub}>
                    <path d="M168 100h24v24h-24z" />
                    <path d="M176 112h8m-4-4v8" />
                </g>
                {entries.map(({ kind }) => {
                    const { x, y, code, path } = channels[kind];
                    return <g key={kind} className={styles.signal} data-channel={kind}>
                        <path d={path} />
                        <circle cx={x} cy={y} r="9" />
                        <circle cx={x} cy={y} r="2.5" />
                        <text x={x} y={y + 22} textAnchor="middle">{code}</text>
                    </g>;
                })}
            </svg>
            <div className={styles.diagramBottom}><span>{t.index}</span><span>{String(entries.length).padStart(2, '0')}</span></div>
        </div>
        <ul className={styles.routes} role="list">
            {entries.map(({ href, label, kind }) => {
                const { code, icon: Icon } = channels[kind];
                return <li key={kind}>
                    <Link href={href} data-route={kind} className={styles.route}>
                        <span className={styles.number} aria-hidden="true">{code}</span>
                        <Icon className={styles.icon} size={22} strokeWidth={1.5} aria-hidden="true" />
                        <span className={styles.copy}><strong>{label}</strong><span>{t[kind]}</span></span>
                        <ArrowUpRight className={styles.arrow} size={22} strokeWidth={1.6} aria-hidden="true" />
                    </Link>
                </li>;
            })}
        </ul>
    </div>;
}
