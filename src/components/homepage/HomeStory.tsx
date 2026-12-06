'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowDownRight, ArrowUpRight, Plus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ProjectDeck, type ContactPhoto, type DeckProject } from './ProjectDeck';
import styles from './HomeStory.module.css';

type StoryPoem = { title: string; href: string; verse: string; archiveHref: string };
type Chapter = { id: string; mark: string };
const number = (index: number) => String(index + 1).padStart(2, '0');

const copy = {
    bg: {
        reel: 'Три страни на студиото', work: 'Проекти', photo: 'Фотография', words: 'Стихове',
        workTitle: 'От идея до екран.', photoTitle: 'От другата страна на екрана.', wordsTitle: 'Когато кадърът свърши.',
        allWork: 'Всички проекти', project: 'Отвори проекта', details: 'Как е направен', image: 'Кадър от проекта',
        archive: 'Фотоархив', read: 'Прочети стихотворението', allPoems: 'Всички стихове', frames: 'Избери кадър',
    },
    en: {
        reel: 'Three sides of the studio', work: 'Projects', photo: 'Photography', words: 'Poetry',
        workTitle: 'From idea to screen.', photoTitle: 'On the other side of the screen.', wordsTitle: 'When the frame ends.',
        allWork: 'All projects', project: 'Open project', details: 'Behind the work', image: 'Project screenshot',
        archive: 'Photography archive', read: 'Read the poem', allPoems: 'All poems', frames: 'Choose a frame',
    },
};

export function HomeStory({ projects, photos, poem, locale, photographyHref }: {
    projects: DeckProject[];
    photos: ContactPhoto[];
    poem?: StoryPoem;
    locale: string;
    photographyHref: string;
}) {
    const t = locale === 'bg' ? copy.bg : copy.en;
    const container = useRef<HTMLDivElement>(null);
    const [active, setActive] = useState('');
    const [frame, setFrame] = useState(0);
    const project = projects[0];
    const photo = photos[frame] ?? photos[0];
    const hasWork = Boolean(project);
    const hasPhoto = Boolean(photo);
    const hasPoem = Boolean(poem);
    const chapters: Chapter[] = [
        ...(hasWork ? [{ id: 'home-projects', mark: t.work }] : []),
        ...(hasPhoto ? [{ id: 'home-photography', mark: t.photo }] : []),
        ...(hasPoem ? [{ id: 'home-poetry', mark: t.words }] : []),
    ];

    useEffect(() => {
        if (!container.current || !('IntersectionObserver' in window)) return;
        const sections = container.current.querySelectorAll<HTMLElement>('[data-story-scene]');
        if (!sections.length) return;
        const seen = new Set<string>();
        const observer = new IntersectionObserver(entries => {
            for (const entry of entries) {
                if (entry.isIntersecting) seen.add(entry.target.id);
                else seen.delete(entry.target.id);
            }
            if (seen.size) setActive([...seen].at(-1) || '');
        }, { rootMargin: '-30% 0px -38% 0px' });
        sections.forEach(section => observer.observe(section));
        return () => observer.disconnect();
    }, [hasWork, hasPhoto, hasPoem]);

    if (!chapters.length) return null;
    const current = chapters.some(ch => ch.id === active) ? active : chapters[0].id;
    const counter = (id: string) => number(chapters.findIndex(ch => ch.id === id));
    const mark = (id: string, label: string) => <p className={styles.marker}><span>{counter(id)}</span>{label}</p>;

    return <div ref={container} data-home-story className={styles.story}>
        <div className={styles.reel}>
            <p>{chapters.length === 3 ? t.reel : locale === 'bg' ? 'Избрано от студиото' : 'From the studio'}</p>
            <ol>
                {chapters.map((chapter, i) => <li key={chapter.id}>
                    <a href={`#${chapter.id}`} onClick={() => setActive(chapter.id)} aria-current={current === chapter.id ? 'step' : undefined}>
                        <span>{number(i)}</span>{chapter.mark}
                    </a>
                </li>)}
            </ol>
        </div>

        {project && <section id="home-projects" aria-labelledby="projects-title" data-story-scene="work" data-current={current === 'home-projects'} className={styles.work}>
            <div className={styles.workCopy}>
                {mark('home-projects', t.work)}
                <h2 id="projects-title">{t.workTitle}</h2>
                <ArrowDownRight className={styles.sceneArrow} size={34} strokeWidth={1} aria-hidden="true" />
            </div>
            {project.images[0] && <figure className={styles.projectFrame}>
                <Link href={project.href} aria-label={`${t.project}: ${project.title}`}>
                    <Image src={project.images[0]} alt={`${t.image}: ${project.title}`} width={1600} height={900} unoptimized />
                </Link>
                <figcaption><span>{project.title}</span><span>{project.kind || t.work}</span></figcaption>
            </figure>}
            <div className={styles.workFoot}>
                {!project.images[0] && <h3>{project.title}</h3>}
                {project.description && <p>{project.description}</p>}
                <div className={styles.routes}>
                    <Link href={project.href}>{t.project}<ArrowUpRight size={17} aria-hidden="true" /></Link>
                    <Link href="/projects">{t.allWork}<ArrowUpRight size={17} aria-hidden="true" /></Link>
                </div>
            </div>
            <details className={styles.credits}>
                <summary>{t.details}<Plus size={19} aria-hidden="true" /></summary>
                <ProjectDeck projects={projects} locale={locale} />
            </details>
        </section>}

        {photo && <section id="home-photography" aria-labelledby="home-photography-title" data-story-scene="photo" data-current={current === 'home-photography'} className={styles.photo}>
            <div className={styles.photoCopy}>
                {mark('home-photography', t.photo)}
                <h2 id="home-photography-title">{t.photoTitle}</h2>
            </div>
            <figure className={styles.photoFrame}>
                <Link className={styles.photoImage} href={photo.href}>
                    <Image key={photo.id} src={photo.src} alt={photo.alt} width={1200} height={900} unoptimized loading="lazy" />
                </Link>
                <figcaption aria-live="polite">
                    <span>{photo.title}</span><span>{number(frame)} / {String(photos.length).padStart(2, '0')}</span>
                </figcaption>
            </figure>
            <div className={styles.photoFoot}>
                {photos.length > 1 && <div role="group" aria-label={t.frames} className={styles.thumbs}>
                    {photos.map((item, index) => <button key={item.id} type="button" onClick={() => setFrame(index)}
                        aria-label={item.title} aria-pressed={photo.id === item.id}>
                        <Image src={item.src} alt="" width={72} height={54} unoptimized loading="lazy" />
                    </button>)}
                </div>}
                <div className={styles.routes}><Link href={photographyHref}>{t.archive}<ArrowUpRight size={17} aria-hidden="true" /></Link></div>
            </div>
        </section>}

        {poem && <section id="home-poetry" aria-labelledby="home-poetry-title" data-story-scene="words" data-current={current === 'home-poetry'} className={styles.words}>
            <div className={styles.quoteMark} aria-hidden="true">“</div>
            <div className={styles.wordsCopy}>
                {mark('home-poetry', t.words)}
                <h2 id="home-poetry-title">{t.wordsTitle}</h2>
            </div>
            <div className={styles.poem}>
                <h3><Link href={poem.href}>{poem.title}</Link></h3>
                {poem.verse && <blockquote>{poem.verse}</blockquote>}
                <div className={styles.routes}>
                    <Link href={poem.href}>{t.read}<ArrowUpRight size={17} aria-hidden="true" /></Link>
                    <Link href={poem.archiveHref}>{t.allPoems}<ArrowUpRight size={17} aria-hidden="true" /></Link>
                </div>
            </div>
        </section>}
    </div>;
}
