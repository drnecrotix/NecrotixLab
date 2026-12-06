import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { PracticeRobot } from './PracticeRobot';
import styles from './PracticeMap.module.css';

type PracticeKind = 'services' | 'lab' | 'engineering' | 'wiki';
type PracticeEntry = { href: string; label: string; kind: PracticeKind };

const copy = {
    bg: {
        index: 'Направления', unit: 'Робот на ателието',
        services: 'Уебсайтове, дигитални продукти и работа с клиенти.',
        lab: 'Уеб инструменти за файлове, данни и технически задачи.',
        engineering: 'CAD чертежи, CNC програмиране и работа с G-code.',
        wiki: 'Документация, бележки и контекст за работата ми.',
    },
    en: {
        index: 'Areas of work', unit: 'Workshop rover',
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
        <div className={styles.stage} data-practice-stage aria-hidden="true">
            <PracticeRobot />
            <span className={styles.unit}>NL<span>–</span>04 <small>{t.unit}</small></span>
        </div>
        <ul className={styles.routes} aria-label={t.index} role="list">
            {entries.map(({ href, label, kind }) => <li key={kind}>
                <Link href={href} data-route={kind} className={styles.route}>
                    <span className={styles.copy}><strong>{label}</strong><span>{t[kind]}</span></span>
                    <ArrowUpRight className={styles.arrow} size={18} strokeWidth={1.55} aria-hidden="true" />
                </Link>
            </li>)}
        </ul>
    </div>;
}
