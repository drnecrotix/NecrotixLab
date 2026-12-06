'use client';

import { ArrowUpRight } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { GoogleReviewLinks } from '@/lib/google-review-links';
import styles from './GoogleReviews.module.css';

const copy = {
    bg: {
        title: 'Отзиви в Google',
        description: 'Виж какво споделят клиентите за работата с NecrotixLab.',
        joke: 'NL‑04 може да маха, но още не пише отзиви.',
        read: 'Прочети отзивите',
        write: 'Остави отзив в Google',
        invitation: 'Работили сме заедно? Сподели впечатленията си в Google.',
    },
    en: {
        title: 'Google Reviews',
        description: 'See what clients say about working with NecrotixLab.',
        joke: 'NL‑04 can wave, but it can’t write reviews.',
        read: 'Read reviews',
        write: 'Leave a Google review',
        invitation: 'Worked with NecrotixLab? Share your experience on Google.',
    },
};

export function GoogleReviews({ links, locale }: { links: GoogleReviewLinks; locale: string }) {
    const banner = useRef<HTMLElement>(null);
    const visible = Boolean(links.profileUrl || links.writeUrl);
    useEffect(() => {
        const node = banner.current;
        if (!node || !visible || !('IntersectionObserver' in window)) return;
        const observer = new IntersectionObserver((entries) => {
            if (!entries.some(entry => entry.isIntersecting)) return;
            node.setAttribute('data-in-view', '');
            observer.disconnect();
        }, { threshold: .2 });
        observer.observe(node);
        return () => observer.disconnect();
    }, [visible]);

    if (!visible) return null;
    const t = locale === 'bg' ? copy.bg : copy.en;

    return <section ref={banner} className={styles.review} aria-labelledby="home-google-reviews-title" data-google-reviews>
        <span className={styles.seal} data-review-mascot aria-hidden="true">
            <svg className={styles.machine} viewBox="0 0 42 42" width="38" height="38" fill="none" focusable="false">
                <path d="M7.5 18.5V12l3.5-4h18l5 4v15l-4 4H15l-7 5 1-8-2-2v-7.5Z"
                    stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
                <path d="M13 14h15l1.5 2v7l-2 2H13l-2-2v-7l2-2Z" fill="currentColor" fillOpacity=".14" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
                <g className={styles.visor} stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <path d="M16.5 19.5h2.5m4.5 0H26" />
                </g>
                <path d="M20 8V5m-6 22h2m9 0h3m8-18 2-2m-1 6 3-1" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                <circle cx="20" cy="3.5" r="1.25" fill="currentColor" />
                <path className={styles.spark} d="M34 29l2.2-2.2m.8 5h3m-6.4 2 .8 2.4" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" />
            </svg>
        </span>
        <div className={styles.copy}>
            <h3 id="home-google-reviews-title">{t.title}</h3>
            <p>{links.writeUrl && <span className={styles.joke}>{t.joke} </span>}{links.profileUrl && !links.writeUrl ? t.description : t.invitation}</p>
        </div>
        <div className={styles.links}>
            {links.writeUrl &&
                <a href={links.writeUrl} className={styles.primary}>{t.write}<ArrowUpRight size={15} aria-hidden="true" /></a>}
            {links.profileUrl && links.profileUrl !== links.writeUrl &&
                <a href={links.profileUrl} className={links.writeUrl ? styles.secondary : styles.primary}>{t.read}<ArrowUpRight size={15} aria-hidden="true" /></a>}
        </div>
    </section>;
}
