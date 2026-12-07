'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Github, Instagram, Linkedin, Link2, MessageCircle } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { safeAboutUrl, type HomepageAbout } from '@/lib/home-about';
import styles from './HomeAbout.module.css';

import type { HomeActivityEntry } from '@/lib/home-activity';

const copy = {
    bg: {
        label: 'За мен',
        intro: 'Аз съм Никола. Проектирам и изграждам сайтове и дигитални инструменти. Работиш директно с мен, от първия разговор до готовия продукт.',
        process: 'Моят опит', background: 'Работата ми събира уеб разработка, техническа практика и дизайн. Започвам от задачата, която искаш да решиш, а не от готов шаблон.', projects: 'Проекти', journey: 'Дневник', allProjects: 'Всички проекти', collaborate: 'Да работим заедно', prompt: 'Не е нужно да имаш готово задание. Достатъчно е да ми кажеш какво искаш да постигнеш.',
        contact: 'Разкажи ми за проекта си', partners: 'Партньори', more: 'Повече за мен', portrait: 'Портрет на Никола',
    },
    en: {
        label: 'About',
        intro: 'I’m Nikola. I design and build websites and digital tools. You work directly with me, from the first conversation to the finished product.',
        process: 'My background', background: 'My work brings together web development, technical practice and design. I start with the problem you want to solve, rather than a ready-made template.', projects: 'Projects', journey: 'Journey', allProjects: 'All projects', collaborate: 'Let’s work together', prompt: 'You don’t need a finished brief. Start by telling me what you want to achieve.',
        contact: 'Tell me about your project', partners: 'Partners', more: 'More about me', portrait: 'Portrait of Nikola',
    },
} as const;

export function HomeAbout({ config, profileImage, locale, showWiki, projects, journey, socialLinks = [] }: {
    config: HomepageAbout; profileImage: string; locale: string; showWiki: boolean;
    projects: HomeActivityEntry[]; journey: HomeActivityEntry[]; socialLinks?: { label: string; url: string }[];
}) {
    const section = useRef<HTMLElement>(null);
    const bg = locale === 'bg';
    const t = bg ? copy.bg : copy.en;
    const portrait = config.portrait || safeAboutUrl(profileImage);
    const bio = (bg ? config.copyBg : config.copyEn) || t.intro;
    const background = (bg ? config.backgroundBg : config.backgroundEn) || t.background;
    const socials = socialLinks.flatMap(({ label, url }) => {
        const href = safeAboutUrl(url);
        return label && href.startsWith('https://') ? [{ label, href }] : [];
    }).filter((link, index, links) => links.findIndex(other => other.href === link.href) === index).slice(0, 5);
    const icons = { github: Github, instagram: Instagram, linkedin: Linkedin, discord: MessageCircle } as const;

    useEffect(() => {
        const node = section.current;
        if (!node || !('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const observer = new IntersectionObserver((entries) => {
            for (const entry of entries) {
                if (!entry.isIntersecting) continue;
                entry.target.setAttribute('data-in-view', '');
                observer.unobserve(entry.target);
            }
        }, { threshold: .12 });
        node.querySelectorAll('[data-about-reveal]').forEach(item => observer.observe(item));
        return () => observer.disconnect();
    }, []);

    const partners = config.partners.filter(partner => partner.kind === 'partner');
    const inviteUnderPortrait = Boolean(portrait) && !partners.some(partner => Boolean(partner.logo));
    const invite = <div className={`${styles.panel} ${styles.invite}`} data-home-invite data-about-reveal>
        <h3 className={styles.label}>{t.collaborate}</h3>
        <p>{t.prompt}</p>
        <Link href="/contact" className={styles.contact}>
            <span className={styles.contactLabel}>
                <span>{t.contact}</span>
                <span aria-hidden="true">{t.contact}</span>
            </span>
        </Link>
    </div>;
    const dateFormat = new Intl.DateTimeFormat(bg ? 'bg-BG' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
    const dateRows = (items: HomeActivityEntry[]) => <ul className={styles.activityList}>
        {items.map(item => <li key={item.href}>
            <Link href={item.href}>
                <time dateTime={item.date}>{dateFormat.format(new Date(item.date))}</time>
                <span className={styles.activityCopy}>
                    <strong>{item.title}</strong>
                    {item.category && <span className={styles.activityCategory}>{item.category}</span>}
                </span>
            </Link>
        </li>)}
    </ul>;
    return <section id="home-about" className={styles.about} aria-labelledby="home-about-title" ref={section}>
        <div className={styles.layout} data-has-center={Boolean(portrait || partners.length)} data-has-portrait={Boolean(portrait)}>
            <div className={styles.column}>
                <div className={`${styles.panel} ${styles.story}`} data-about-reveal>
                    <h2 id="home-about-title" className={styles.label}>{t.label}</h2>
                    <p className={styles.bio}>{bio}</p>
                    {socials.length > 0 && <div className={styles.socials}>
                        {socials.map(({ label, href }) => {
                            const key = label.toLowerCase() as keyof typeof icons;
                            const Icon = Object.hasOwn(icons, key) ? icons[key] : Link2;
                            return <a key={href} href={href} aria-label={label} title={label}><Icon size={20} aria-hidden="true" /></a>;
                        })}
                    </div>}
                </div>
                <div className={`${styles.panel} ${styles.process}`} data-about-reveal>
                    <h3 className={styles.label}>{t.process}</h3>
                    <p className={styles.background}>{background}</p>
                    {config.signature && <Image src={config.signature} alt="" width={320} height={112} unoptimized loading="lazy"
                        className={styles.signature} data-home-signature />}
                    {showWiki && <Link className={styles.more} href="/wiki">{t.more}</Link>}
                </div>

            </div>

            {(portrait || partners.length > 0) && <div className={styles.column} data-home-portrait-column>
                {portrait && <figure className={styles.portrait} data-about-reveal>
                    <Image src={portrait} width={600} height={600} alt={t.portrait} unoptimized loading="lazy"
                        sizes="(max-width: 720px) 90vw, 33vw" />
                </figure>}
                {inviteUnderPortrait && invite}
                {partners.length > 0 && <div className={`${styles.panel} ${styles.relationships}`} data-home-relationships data-about-reveal>
                    <h3 className={styles.label}>{t.partners}</h3>
                    <ul className={styles.logos}>
                        {partners.map(partner => {
                            const logo = partner.logo ? <Image src={partner.logo} alt={partner.name} width={120} height={48}
                                unoptimized loading="lazy" /> : <span>{partner.name}</span>;
                            return <li key={partner.name}>{partner.href ? <Link href={partner.href}>{logo}</Link> : logo}</li>;
                        })}
                    </ul>
                </div>}
            </div>}

            <div className={styles.column}>
                {journey.length > 0 && <div className={`${styles.panel} ${styles.journey}`} data-about-reveal data-home-journey>
                    <h3 className={styles.label}>{t.journey}</h3>
                    {dateRows(journey)}
                </div>}
                {projects.length > 0 && <div className={`${styles.panel} ${styles.work}`} data-about-reveal data-home-about-projects>
                    <h3 className={styles.label}>{t.projects}</h3>
                    {dateRows(projects)}
                    <Link href="/projects" className={styles.more}>{t.allProjects}</Link>
                </div>}
                {!inviteUnderPortrait && invite}
            </div>
        </div>
    </section>;
}
