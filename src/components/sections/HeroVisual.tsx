'use client';

import type { PointerEvent } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowDown, ArrowUpRight, Bot, ChevronDown, Github, Instagram, Linkedin, MessageCircle, Zap } from 'lucide-react';
import { defaultHomepageContent, type HomepageContent } from '@/lib/homepage-content';
import type { PublicIdentity } from '@/lib/public-identity';
import styles from './HeroVisual.module.css';

type Props = {
    content: HomepageContent;
    identity: PublicIdentity;
    locale: string;
    projectsHref?: string;
    canShowWorkspace: boolean;
    wikiHref?: string;
    shortcuts: { href: string; label: string }[];
};

function externalUrl(value: string) {
    try {
        const url = new URL(value);
        return url.protocol === 'https:' && !url.username && !url.password ? url.href : undefined;
    } catch { return undefined; }
}

function siteUrl(value: string) {
    if (value.startsWith('/') && !value.startsWith('//') && !value.includes('\\')) return value;
    return externalUrl(value);
}

function followPointer(event: PointerEvent<HTMLElement>) {
    if (event.pointerType !== 'mouse' || !window.matchMedia('(prefers-reduced-motion: no-preference)').matches) return;
    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty('--beam-x', `${event.clientX - rect.left}px`);
    event.currentTarget.style.setProperty('--beam-y', `${event.clientY - rect.top}px`);
}

const localized = {
    en: {
        intro: 'I build digital systems, creative projects and online communities.',
        collaboration: 'Open to new collaborations, creative work and technical projects.',
        bio: 'I develop digital products and communities. I also write poetry and take photographs.',
        role: 'Developer & creator', openProfile: 'Profile & social links', wiki: 'Full profile',
        contact: 'Send an inquiry', work: 'View my work', nav: 'Explore NecrotixLab',
        workspace: 'Explore projects', assistant: 'Open the assistant',
    },
    bg: {
        intro: 'Разработвам дигитални продукти, творчески проекти и онлайн общности.',
        collaboration: 'Отворен съм за съвместна работа по технически и творчески проекти.',
        bio: 'Разработвам дигитални продукти и общности. Пиша стихове и се занимавам с фотография.',
        role: 'Разработчик и автор', openProfile: 'Профил и социални линкове', wiki: 'Пълен профил',
        contact: 'Изпрати запитване', work: 'Виж проектите', nav: 'Разгледай NecrotixLab',
        workspace: 'Виж проектите', assistant: 'Отвори асистента',
    },
} as const;

export function HeroVisual({ content, identity, locale, projectsHref, canShowWorkspace, wikiHref, shortcuts }: Props) {
    const t = locale === 'bg' ? localized.bg : localized.en;
    const localize = (value: string, original: string, fallback: string) => value.trim() && (locale !== 'bg' || value !== original) ? value : fallback;
    const intro = localize(content.intro, defaultHomepageContent.intro, t.intro);
    const collaboration = localize(content.collaboration, defaultHomepageContent.collaboration, t.collaboration);
    const bio = localize(content.profileDescription, defaultHomepageContent.profileDescription, t.bio);
    const role = localize(content.profileTitle, defaultHomepageContent.profileTitle, t.role);
    const workspaceLabel = localize(content.workspaceTooltip, defaultHomepageContent.workspaceTooltip, t.workspace);
    const assistantLabel = localize(content.assistantTooltip, defaultHomepageContent.assistantTooltip, t.assistant);
    const workspace = canShowWorkspace ? siteUrl(content.workspaceUrl) || projectsHref : undefined;
    const profileImage = siteUrl(content.profileImage || identity.avatar);
    const social = [
        { url: externalUrl(identity.githubUrl), label: 'GitHub', Icon: Github },
        { url: externalUrl(identity.linkedinUrl), label: 'LinkedIn', Icon: Linkedin },
        { url: externalUrl(identity.instagramUrl), label: 'Instagram', Icon: Instagram },
        { url: externalUrl(identity.discordUrl), label: 'Discord', Icon: MessageCircle },
    ].filter(link => link.url);
    const accessibleTitle = [content.lineOne, content.lineTwoPrefix, content.lineTwoSuffix].filter(Boolean).join(' ');

    return (
        <header className={styles.hero} id="home-hero" onPointerMove={followPointer}>
            <div className={styles.backdrop} data-hero-motion aria-hidden="true"><div className={styles.beam} /></div>
            <div className={styles.layout}>
                <div className={styles.intro}>
                    <p>{intro}</p>
                    {content.showCapabilities && <details className={styles.profile} data-home-bio>
                        <summary aria-label={t.openProfile}><span>{content.availabilityLabel}</span><ChevronDown size={16} aria-hidden="true" /></summary>
                        <div className={styles.panel}>
                            <div className={styles.profileHeading}>
                                {profileImage && <Image src={profileImage} alt="" width={48} height={48} unoptimized />}
                                <div><strong>{identity.name}</strong><p>{role}</p></div>
                            </div>
                            <p>{bio}</p>
                            <div className={styles.social}>
                                {social.map(({ url, label, Icon }) => <a key={label} href={url} target="_blank" rel="noopener noreferrer" aria-label={label} title={label}><Icon size={18} aria-hidden="true" /></a>)}
                                {wikiHref && <Link href={wikiHref}>{t.wiki}<ArrowUpRight size={14} aria-hidden="true" /></Link>}
                            </div>
                        </div>
                    </details>}
                </div>
                <div className={styles.signature}>
                    <h1 className={styles.srOnly}>{accessibleTitle || 'NecrotixLab'}</h1>
                    <div className={styles.signatureLine} data-hero-line><span aria-hidden="true">{content.lineOne}</span></div>
                    <div className={styles.signatureLine} data-hero-line>
                        <span aria-hidden="true">{content.lineTwoPrefix}</span>
                        {workspace && <Link href={workspace} data-hero-workspace className={`${styles.icon} ${styles.zap}`} aria-label={workspaceLabel} title={workspaceLabel}><Zap aria-hidden="true" strokeWidth={1.6} /></Link>}
                        <span aria-hidden="true">{content.lineTwoSuffix}</span>
                    </div>
                    <div className={styles.signatureLine} data-hero-line>
                        <span aria-hidden="true">{content.lineThreePrefix}</span>
                        <button type="button" className={`${styles.icon} ${styles.bot}`} aria-label={assistantLabel} title={assistantLabel} data-hero-assistant onClick={event => {
                            const rect = event.currentTarget.getBoundingClientRect();
                            window.dispatchEvent(new CustomEvent('portfolio:toggle-chatbot', { detail: { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 } }));
                        }}><Bot aria-hidden="true" strokeWidth={1.6} /></button>
                        <span aria-hidden="true">{content.lineThreeSuffix}</span>
                    </div>
                </div>
                <p className={styles.collaboration}>{collaboration}</p>
                <div className={styles.actions}>
                    <Link href="/contact" className={styles.primary}>{t.contact}<ArrowUpRight size={17} aria-hidden="true" /></Link>
                    {projectsHref && <Link href={projectsHref} className={styles.secondary}>{t.work}<ArrowDown size={17} aria-hidden="true" /></Link>}
                </div>
                {shortcuts.length > 0 && <nav className={styles.shortcuts} aria-label={t.nav}>
                    {shortcuts.map(({ href, label }) => <Link key={href} href={href}>{label}</Link>)}
                </nav>}
            </div>
        </header>
    );
}
