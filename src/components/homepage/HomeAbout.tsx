'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { safeAboutUrl, type HomepageAbout, type HomepagePartner } from '@/lib/home-about';
import styles from './HomeAbout.module.css';

const copy = {
    bg: {
        label: 'За мен',
        intro: 'Аз съм Никола. Проектирам и изграждам сайтове и дигитални инструменти. Работиш директно с мен, от първия разговор до готовия продукт.',
        process: 'Как работя', steps: ['Уточняваме целта', 'Подреждаме решението', 'Изграждам и тествам'], work: 'С какво помагам', workItems: ['Уебсайтове', 'Дигитални инструменти', 'Онлайн общности'], collaborate: 'Да работим заедно', prompt: 'Не е нужно да имаш готово задание. Достатъчно е да ми кажеш какво искаш да постигнеш.',
        contact: 'Разкажи ми за проекта си', clients: 'Клиенти', partners: 'Партньори', more: 'Повече за мен', portrait: 'Портрет на Никола',
    },
    en: {
        label: 'About',
        intro: 'I’m Nikola. I design and build websites and digital tools. You work directly with me, from the first conversation to the finished product.',
        process: 'How I work', steps: ['Agree on the goal', 'Shape the solution', 'Build and test'], work: 'What I build', workItems: ['Websites', 'Digital tools', 'Online communities'], collaborate: 'Let’s work together', prompt: 'You don’t need a finished brief. Start by telling me what you want to achieve.',
        contact: 'Tell me about your project', clients: 'Clients', partners: 'Partners', more: 'More about me', portrait: 'Portrait of Nikola',
    },
} as const;

export function HomeAbout({ config, profileImage, locale, showWiki }: {
    config: HomepageAbout; profileImage: string; locale: string; showWiki: boolean;
}) {
    const section = useRef<HTMLElement>(null);
    const bg = locale === 'bg';
    const t = bg ? copy.bg : copy.en;
    const portrait = config.portrait || safeAboutUrl(profileImage);
    const bio = (bg ? config.copyBg : config.copyEn) || t.intro;

    useEffect(() => {
        const node = section.current;
        if (!node || !('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const observer = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return;
            node.setAttribute('data-in-view', '');
            observer.disconnect();
        }, { threshold: .22 });
        observer.observe(node);
        return () => observer.disconnect();
    }, []);

    const groups: { kind: HomepagePartner['kind']; label: string }[] = [
        { kind: 'client', label: t.clients }, { kind: 'partner', label: t.partners },
    ];
    return <section id="home-about" className={styles.about} aria-labelledby="home-about-title" ref={section}>
        <div className={styles.layout} data-has-center={Boolean(portrait || config.partners.length)}>
            <div className={styles.column}>
                <div className={`${styles.panel} ${styles.story}`}>
                    <h2 id="home-about-title" className={styles.label}>{t.label}</h2>
                    <p className={styles.bio}>{bio}</p>
                    {showWiki && <Link className={styles.more} href="/wiki">{t.more}</Link>}
                </div>
                <div className={`${styles.panel} ${styles.process}`}>
                    <h3 className={styles.label}>{t.process}</h3>
                    <ol>{t.steps.map(step => <li key={step}>{step}</li>)}</ol>
                </div>
            </div>

            {(portrait || config.partners.length > 0) && <div className={styles.column}>
                {portrait && <figure className={styles.portrait}>
                    <Image src={portrait} width={600} height={600} alt={t.portrait} unoptimized loading="lazy"
                        sizes="(max-width: 720px) 90vw, 33vw" />
                </figure>}
                {config.partners.length > 0 && <div className={`${styles.panel} ${styles.relationships}`} data-home-relationships>
                    {groups.map(({ kind, label }) => {
                        const people = config.partners.filter(partner => partner.kind === kind);
                        return people.length > 0 && <div className={styles.group} key={kind}>
                            <h3 className={styles.label}>{label}</h3>
                            <ul>
                                {people.map(person => {
                                    const badge = <>{person.logo && <Image src={person.logo} alt="" width={96} height={40}
                                        unoptimized loading="lazy" />}<span>{person.name}</span></>;
                                    return <li key={person.name}>{person.href ? <Link href={person.href}>{badge}</Link> : <span>{badge}</span>}</li>;
                                })}
                            </ul>
                        </div>;
                    })}
                </div>}
            </div>}

            <div className={styles.column}>
                <div className={`${styles.panel} ${styles.work}`}>
                    <h3 className={styles.label}>{t.work}</h3>
                    <ul>{t.workItems.map(item => <li key={item}>{item}</li>)}</ul>
                </div>
                <div className={`${styles.panel} ${styles.invite}`}>
                    <h3 className={styles.label}>{t.collaborate}</h3>
                    <p>{t.prompt}</p>
                    <Link href="/contact" className={styles.contact}>{t.contact}</Link>
                </div>
            </div>
        </div>
    </section>;
}
