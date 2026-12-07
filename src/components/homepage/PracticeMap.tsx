'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { PracticeRobotStage } from './PracticeRobot';
import styles from './PracticeMap.module.css';

type PracticeKind = 'services' | 'lab' | 'engineering' | 'wiki';
type PracticeEntry = { href: string; label: string; kind: PracticeKind };

const copy = {
    bg: {
        index: 'С какво мога да помогна', unit: 'Робот на ателието', wake: 'Събуди NL‑04',
        services: { label: 'Трябва ми уебсайт', description: 'Представи бизнеса си онлайн и улесни клиентите да се свързват с теб.' },
        lab: { label: 'Трябва ми дигитален инструмент', description: 'Виж примери за работа с файлове и данни, които спестяват ръчни стъпки.' },
        engineering: { label: 'Трябва ми помощ с CAD и CNC', description: 'От технически чертеж до CNC програма и G-code.' },
        wiki: { label: 'Разглеждам какво е възможно', description: 'Виж документация, бележки и примери от работата ми.' },
    },
    en: {
        index: 'How I can help', unit: 'Workshop rover', wake: 'Wake NL‑04',
        services: { label: 'I need a website', description: 'Put your business online and make it easy for customers to reach you.' },
        lab: { label: 'I need a digital tool', description: 'See examples of tools that take manual steps out of working with files and data.' },
        engineering: { label: 'I need CAD & CNC help', description: 'Go from a technical drawing to a CNC program and G-code.' },
        wiki: { label: 'I’m exploring what’s possible', description: 'Read documentation, notes and examples from my work.' },
    },
};

export function PracticeMap({ entries, locale }: { entries: PracticeEntry[]; locale: string }) {
    const routes = useRef<HTMLUListElement>(null);
    const hasEntries = entries.length > 0;
    const t = locale === 'bg' ? copy.bg : copy.en;

    useEffect(() => {
        const list = routes.current;
        if (!list || list.dataset.revealed || !('IntersectionObserver' in window)
            || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const observer = new IntersectionObserver(([entry]) => {
            if (!entry?.isIntersecting || entry.intersectionRatio < .3) return;
            list.dataset.revealed = 'true';
            observer.disconnect();
        }, { threshold: .3 });
        observer.observe(list);
        return () => observer.disconnect();
    }, [hasEntries]);

    if (!hasEntries) return null;
    return <div className={styles.board} data-practice-map>
        <PracticeRobotStage unit={t.unit} wakeLabel={t.wake} />
        <ul ref={routes} className={styles.routes} aria-label={t.index} role="list">
            {entries.map(({ href, kind }) => <li key={kind}>
                <Link href={href} data-route={kind} className={styles.route}>
                    <span className={styles.copy}><strong>{t[kind].label}</strong><span>{t[kind].description}</span></span>
                </Link>
            </li>)}
        </ul>
    </div>;
}
