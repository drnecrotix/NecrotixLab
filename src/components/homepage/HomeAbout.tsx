'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Github, Instagram, Linkedin, Link2, MessageCircle } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { safeAboutUrl, type HomepageAbout, type HomepagePartner } from '@/lib/home-about';
import styles from './HomeAbout.module.css';

type AboutPoem = { title: string; href: string };
type AboutProject = { title: string; href: string; images: string[] };
const githubProfile = 'https://github.com/drnecrotix?tab=repositories';
const repositories = [
    { name: 'NecrotixLab', href: 'https://github.com/drnecrotix/NecrotixLab', bg: 'CMS за дигитални проекти и публикации', en: 'CMS for digital projects and publications' },
    { name: 'BG-GAMER Discord', href: 'https://github.com/drnecrotix/bggamer-discord', bg: 'Уеб портал за Discord общността', en: 'Web portal for the Discord community' },
] as const;

const copy = {
    bg: {
        label: 'За мен',
        intro: 'Аз съм Никола. Проектирам и изграждам сайтове и дигитални инструменти. Работиш директно с мен, от първия разговор до готовия продукт.',
        process: 'Моят опит', background: 'Работата ми събира уеб разработка, техническа практика и дизайн. Започвам от задачата, която искаш да решиш, а не от готов шаблон.', projects: 'Проекти', poetry: 'Стихове от Дневника', allRepos: 'Всички хранилища в GitHub', collaborate: 'Да работим заедно', prompt: 'Не е нужно да имаш готово задание. Достатъчно е да ми кажеш какво искаш да постигнеш.',
        contact: 'Разкажи ми за проекта си', clients: 'Клиенти', partners: 'Партньори', more: 'Повече за мен', portrait: 'Портрет на Никола',
    },
    en: {
        label: 'About',
        intro: 'I’m Nikola. I design and build websites and digital tools. You work directly with me, from the first conversation to the finished product.',
        process: 'My background', background: 'My work brings together web development, technical practice and design. I start with the problem you want to solve, rather than a ready-made template.', projects: 'Projects', poetry: 'Poetry from the Journal', allRepos: 'All GitHub repositories', collaborate: 'Let’s work together', prompt: 'You don’t need a finished brief. Start by telling me what you want to achieve.',
        contact: 'Tell me about your project', clients: 'Clients', partners: 'Partners', more: 'More about me', portrait: 'Portrait of Nikola',
    },
} as const;

export function HomeAbout({ config, profileImage, locale, showWiki, projects, poetry, socialLinks = [] }: {
    config: HomepageAbout; profileImage: string; locale: string; showWiki: boolean;
    projects: AboutProject[]; poetry: AboutPoem[]; socialLinks?: { label: string; url: string }[];
}) {
    const section = useRef<HTMLElement>(null);
    const bg = locale === 'bg';
    const t = bg ? copy.bg : copy.en;
    const portrait = config.portrait || safeAboutUrl(profileImage);
    const bio = (bg ? config.copyBg : config.copyEn) || t.intro;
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

    const groups: { kind: HomepagePartner['kind']; label: string }[] = [
        { kind: 'client', label: t.clients }, { kind: 'partner', label: t.partners },
    ];
    return <section id="home-about" className={styles.about} aria-labelledby="home-about-title" ref={section}>
        <div className={styles.layout} data-has-center={Boolean(portrait || config.partners.length || projects.length)} data-has-portrait={Boolean(portrait)}>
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
                    <p className={styles.background}>{t.background}</p>
                    {showWiki && <Link className={styles.more} href="/wiki">{t.more}</Link>}
                </div>
            </div>

            {(portrait || config.partners.length > 0 || projects.length > 0) && <div className={styles.column}>
                {portrait && <figure className={styles.portrait} data-about-reveal>
                    <Image src={portrait} width={600} height={600} alt={t.portrait} unoptimized loading="lazy"
                        sizes="(max-width: 720px) 90vw, 33vw" />
                </figure>}
                {config.partners.length > 0 && <div className={`${styles.panel} ${styles.relationships}`} data-home-relationships data-about-reveal>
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
                {projects.length > 0 && <div className={`${styles.panel} ${styles.projectPanel}`} data-about-reveal>
                    <h3 className={styles.label}>{t.projects}</h3>
                    <ul className={styles.projectList}>
                        {projects.slice(0, 3).map(project => <li key={project.href}>
                            <Link href={project.href}>
                                {project.images[0] && <Image src={project.images[0]} width={56} height={56}
                                    alt="" unoptimized loading="lazy" />}
                                <strong>{project.title}</strong>
                            </Link>
                        </li>)}
                    </ul>
                </div>}
            </div>}

            <div className={styles.column}>
                {poetry.length > 0 && <div className={`${styles.panel} ${styles.poetry}`} data-about-reveal data-home-poetry>
                    <h3 className={styles.label}>{t.poetry}</h3>
                    <ul className={styles.poemList}>
                        {poetry.map(poem => <li key={poem.href}><Link href={poem.href}>{poem.title}</Link></li>)}
                    </ul>
                </div>}
                <div className={`${styles.panel} ${styles.work}`} data-about-reveal>
                    <h3 className={styles.label}>GitHub</h3>
                    <ul className={styles.repoList}>
                        {repositories.map(repo => <li key={repo.href}>
                            <a href={repo.href}><strong>{repo.name}</strong><span>{bg ? repo.bg : repo.en}</span></a>
                        </li>)}
                    </ul>
                    <a href={githubProfile} className={styles.more}>{t.allRepos}</a>
                </div>
                <div className={`${styles.panel} ${styles.invite}`} data-about-reveal>
                    <h3 className={styles.label}>{t.collaborate}</h3>
                    <p>{t.prompt}</p>
                    <Link href="/contact" className={styles.contact}>{t.contact}</Link>
                </div>
            </div>
        </div>
    </section>;
}
