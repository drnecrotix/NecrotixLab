'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import type { DeckProject } from './ProjectDeck';
import { StudioHeading } from './StudioHeading';
import styles from './LandingProjects.module.css';

export type LandingProject = DeckProject & {
    audience?: string;
    problem?: string;
    role?: string;
};

const copy = {
    bg: {
        heading: 'Проекти', featured: 'Избран проект', audience: 'За кого',
        problem: 'Какво решава', role: 'Моята роля', open: 'Виж проекта',
        more: 'Още проекти', proof: 'Код и технологии зад проектите',
    },
    en: {
        heading: 'Projects', featured: 'Featured project', audience: 'For whom',
        problem: 'What it solves', role: 'My role', open: 'View project',
        more: 'More projects', proof: 'Code and technologies behind the projects',
    },
};

export function LandingProjects({ projects, locale, proofHref }: {
    projects: LandingProject[];
    locale: string;
    proofHref?: string;
}) {
    const featureRef = useRef<HTMLElement>(null);
    const [featured, ...others] = projects;
    const ui = locale === 'bg' ? copy.bg : copy.en;

    useEffect(() => {
        const node = featureRef.current;
        if (!node || !('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        const observer = new IntersectionObserver(([entry]) => {
            if (!entry?.isIntersecting) return;
            node.dataset.projectRevealed = 'true';
            observer.disconnect();
        }, { threshold: 0.06 });
        observer.observe(node);
        return () => observer.disconnect();
    }, [featured?.id]);

    if (!featured) return null;
    const image = featured.images[0];
    const fields = (['audience', 'problem', 'role'] as const).flatMap(key => {
        const value = featured[key]?.trim();
        return value ? [{ key, value }] : [];
    });

    return (
        <section tabIndex={-1} id="home-projects" aria-labelledby="projects-title" className={styles.section}>
            <div className={styles.content}>
                <StudioHeading id="projects-title" title={ui.heading} tone="projects" />
                <article ref={featureRef} className={styles.feature} data-landing-project={featured.id} data-has-image={Boolean(image)} aria-labelledby="featured-project-title">
                    {image && (
                        <figure className={styles.art} data-project-art>
                            <Image src={image} alt={featured.title} width={1440} height={810} loading="lazy"
                                sizes="(max-width: 760px) calc(100vw - 32px), (max-width: 1400px) 57vw, 790px"
                                unoptimized className={styles.image} />
                        </figure>
                    )}
                    <div className={styles.story} data-project-story>
                        <div className={styles.eyebrow}>
                            <span>{ui.featured}</span>
                            <span className={styles.status} data-project-status data-status={featured.status.kind}>{featured.status.label}</span>
                        </div>
                        <h3 id="featured-project-title" className={styles.title}>{featured.title}</h3>
                        {featured.summary?.trim() && <p className={styles.summary} data-project-summary>{featured.summary}</p>}
                        {fields.length > 0 && <dl className={styles.details}>
                            {fields.map(({ key, value }) => (
                                <div key={key}><dt>{ui[key]}</dt><dd>{value}</dd></div>
                            ))}
                        </dl>}
                        <Link className={styles.primary} href={featured.href} aria-label={ui.open + ': ' + featured.title}>{ui.open}</Link>
                    </div>
                </article>
                {(others.length > 0 || proofHref) && <div className={styles.other}>
                    {others.length > 0 && <ul aria-label={ui.more} className={styles.list}>
                        {others.slice(0, 2).map(project => <li key={project.id}>
                            <Link href={project.href}>{project.title}</Link>
                            {project.summary && <p className={styles.relatedSummary}>{project.summary}</p>}
                        </li>)}
                    </ul>}
                    {proofHref && <Link className={styles.proof} href={proofHref}>{ui.proof}</Link>}
                </div>}
            </div>
        </section>
    );
}
