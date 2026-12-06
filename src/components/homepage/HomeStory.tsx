'use client';

import { useState, type MouseEvent } from 'react';
import { ProjectDeck, type DeckProject } from './ProjectDeck';
import styles from './HomeStory.module.css';

type Chapter = { id: string; mark: string };
const number = (index: number) => String(index + 1).padStart(2, '0');

const copy = {
    bg: { reel: 'От студиото', work: 'Проекти', workTitle: 'От идея до екран.' },
    en: { reel: 'From the studio', work: 'Projects', workTitle: 'From idea to screen.' },
};

export function HomeStory({ projects, collectionLabel, locale }: {
    projects: DeckProject[];
    collectionLabel: string;
    locale: string;
}) {
    const t = locale === 'bg' ? copy.bg : copy.en;
    const [active, setActive] = useState('');
    const project = projects[0];
    const hasWork = Boolean(project);
    const chapters: Chapter[] = [
        ...(hasWork ? [{ id: 'home-projects', mark: t.work }] : []),
        ...(collectionLabel ? [{ id: 'home-journal', mark: collectionLabel }] : []),
    ];

    const jump = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
        if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        const scene = document.getElementById(id);
        if (!scene) return;
        event.preventDefault();
        if (window.location.hash !== `#${id}`) window.history.pushState(null, '', `#${id}`);
        scene.focus({ preventScroll: true });
        scene.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
        setActive(id);
    };

    if (!chapters.length) return null;
    const current = chapters.some(ch => ch.id === active) ? active : chapters[0].id;
    const counter = (id: string) => number(chapters.findIndex(ch => ch.id === id));
    const mark = (id: string, label: string) => <p className={styles.marker}><span>{counter(id)}</span>{label}</p>;

    return <div data-home-story className={styles.story}>
        <div className={styles.reel}>
            <p>{t.reel}</p>
            <ol>
                {chapters.map((chapter, i) => <li key={chapter.id}>
                    <a href={`#${chapter.id}`} onClick={(event) => jump(event, chapter.id)} aria-current={current === chapter.id ? 'step' : undefined}>
                        <span>{number(i)}</span>{chapter.mark}
                    </a>
                </li>)}
            </ol>
        </div>

        {project && <section tabIndex={-1} id="home-projects" aria-labelledby="projects-title" data-story-scene="work" data-current={current === 'home-projects'} className={styles.work}>
            <div className={styles.workCopy}>
                {mark('home-projects', t.work)}
                <h2 id="projects-title">{t.workTitle}</h2>
            </div>
            <ProjectDeck projects={projects} locale={locale} />
        </section>}

    </div>;
}
