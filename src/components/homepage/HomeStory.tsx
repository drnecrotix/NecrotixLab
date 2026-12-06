'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { useState, type MouseEvent } from 'react';
import { ProjectDeck, type ContactPhoto, type DeckProject } from './ProjectDeck';
import styles from './HomeStory.module.css';

type Chapter = { id: string; mark: string };
const number = (index: number) => String(index + 1).padStart(2, '0');

const copy = {
    bg: {
        reel: 'От студиото', work: 'Проекти', photo: 'Фотография', journal: 'Дневник',
        workTitle: 'От идея до екран.', photoTitle: 'Фотография', photoSeries: 'Кадри от фотоархива',
        archive: 'Фотоархив', frames: 'Избери кадър',
    },
    en: {
        reel: 'From the studio', work: 'Projects', photo: 'Photography', journal: 'Journal',
        workTitle: 'From idea to screen.', photoTitle: 'Photography', photoSeries: 'Frames from the archive',
        archive: 'Photography archive', frames: 'Choose a frame',
    },
};

export function HomeStory({ projects, photos, showJournal, locale, photographyHref }: {
    projects: DeckProject[];
    photos: ContactPhoto[];
    showJournal: boolean;
    locale: string;
    photographyHref: string;
}) {
    const t = locale === 'bg' ? copy.bg : copy.en;
    const [active, setActive] = useState('');
    const [frame, setFrame] = useState(0);
    const project = projects[0];
    const photo = photos[frame] ?? photos[0];
    const hasWork = Boolean(project);
    const hasPhoto = Boolean(photo);
    const chapters: Chapter[] = [
        ...(hasWork ? [{ id: 'home-projects', mark: t.work }] : []),
        ...(hasPhoto ? [{ id: 'home-photography', mark: t.photo }] : []),
        ...(showJournal ? [{ id: 'home-journal', mark: t.journal }] : []),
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

        {photo && <section tabIndex={-1} id="home-photography" aria-labelledby="home-photography-title" data-story-scene="photo" data-current={current === 'home-photography'} className={styles.photo}>
            <div className={styles.photoCopy}>
                {mark('home-photography', t.photoSeries)}
                <h2 id="home-photography-title">{t.photoTitle}</h2>
                <div className={styles.routes}><Link href={photographyHref}>{t.archive}<ArrowUpRight size={17} aria-hidden="true" /></Link></div>
            </div>
            <figure className={styles.photoFrame}>
                <Link className={styles.photoImage} href={photo.href}>
                    <Image key={photo.id} src={photo.src} alt={photo.alt} width={1200} height={900} unoptimized loading="lazy" />
                </Link>
                <figcaption aria-live="polite">
                    <span>{photo.title}</span><span>{number(frame)} / {String(photos.length).padStart(2, '0')}</span>
                </figcaption>
            </figure>
            {photos.length > 1 && <div role="group" aria-label={t.frames} className={styles.thumbs}>
                {photos.map((item, index) => <button key={item.id} type="button" onClick={() => setFrame(index)}
                    aria-label={item.title} aria-pressed={photo.id === item.id}>
                    <Image src={item.src} alt="" width={148} height={92} unoptimized loading="lazy" />
                    <span aria-hidden="true">{number(index)}</span>
                </button>)}
            </div>}
        </section>}
    </div>;
}
