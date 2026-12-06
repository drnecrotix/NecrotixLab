'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, Braces, Image as ImageIcon, Layers3, Maximize2, X } from 'lucide-react';
import { useId, useRef, useState, type KeyboardEvent } from 'react';
import styles from './ProjectDeck.module.css';

export type DeckProject = {
    id: string;
    title: string;
    href: string;
    description: string;
    kind?: string;
    role?: string;
    technologies: string[];
    images: string[];
};

export type ContactPhoto = {
    id: string;
    title: string;
    alt: string;
    src: string;
    href: string;
};

const labels = {
    bg: {
        selector: 'Избрани проекти', preview: 'Визия', details: 'Зад проекта', open: 'Виж проекта',
        role: 'Моята роля', technology: 'Технологии', screenshot: 'Кадър', completed: 'Завършен проект',
        photographs: 'Избрани фотографии', photoArchive: 'Всички фотографии', enlarge: 'Увеличи кадъра', close: 'Затвори кадъра',
    },
    en: {
        selector: 'Selected projects', preview: 'Preview', details: 'Behind the project', open: 'View project',
        role: 'My role', technology: 'Technologies', screenshot: 'Image', completed: 'Completed project',
        photographs: 'Selected photographs', photoArchive: 'Photography archive', enlarge: 'Enlarge image', close: 'Close image',
    },
};

type Labels = typeof labels.bg;

function tabKeys(event: KeyboardEvent<HTMLButtonElement>, index: number, total: number, select: (next: number) => void) {
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? total - 1
        : event.key === 'ArrowRight' || event.key === 'ArrowDown' ? (index + 1) % total
        : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? (index - 1 + total) % total : undefined;
    if (next === undefined) return;
    event.preventDefault();
    select(next);
    (event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next])?.focus();
}

function ProjectStage({ project, ui }: { project: DeckProject; ui: Labels }) {
    const titleId = useId();
    const [mode, setMode] = useState(project.images.length ? 0 : 1);
    const [shot, setShot] = useState(0);
    const canSwitch = project.images.length > 0;
    const projectImage = project.images[shot];
    const dialog = useRef<HTMLDialogElement>(null);
    const openImage = useRef<HTMLButtonElement>(null);

    return (
        <article className={styles.project} aria-labelledby={titleId}>
            <div className={styles.projectMeta}>
                <p className={styles.kind}><span aria-hidden="true" />{project.kind || ui.completed}</p>
                <h3 id={titleId}><Link href={project.href}>{project.title}</Link></h3>
            </div>

            <div className={styles.stage}>
                {canSwitch && <div role="tablist" aria-label={project.title} className={styles.modeTabs}>
                    {[ui.preview, ui.details].map((label, index) => {
                        const Icon = index === 0 ? ImageIcon : Braces;
                        return <button type="button" role="tab" id={`${titleId}-mode-${index}`} aria-controls={`${titleId}-pane-${index}`}
                            aria-selected={mode === index} tabIndex={mode === index ? 0 : -1} key={label}
                            onClick={() => setMode(index)} onKeyDown={event => tabKeys(event, index, 2, setMode)}>
                            <Icon size={16} aria-hidden="true" /> {label}
                        </button>;
                    })}
                </div>}

                {canSwitch && <div id={`${titleId}-pane-0`} role="tabpanel" aria-labelledby={`${titleId}-mode-0`} hidden={mode !== 0}>
                    <button className={styles.stageImage} type="button" ref={openImage} aria-haspopup="dialog"
                        aria-label={`${ui.enlarge}: ${project.title}`} onClick={() => dialog.current?.showModal()}>
                        <Image key={projectImage} src={projectImage} alt="" width={1000} height={600} unoptimized />
                        <span className={styles.expand} aria-hidden="true"><Maximize2 size={18} /></span>
                    </button>
                    {project.images.length > 1 && <div className={styles.shots} role="group" aria-label={ui.preview}>
                        {project.images.map((image, index) => <button key={image} type="button" aria-pressed={shot === index} onClick={() => setShot(index)} aria-label={`${ui.screenshot} ${index + 1}`}>{String(index + 1).padStart(2, '0')}</button>)}
                    </div>}
                    <dialog ref={dialog} className={styles.imageDialog} aria-label={project.title}
                        onClose={() => openImage.current?.focus()}
                        onClick={event => {
                            if (event.target !== event.currentTarget) return;
                            const rect = event.currentTarget.getBoundingClientRect();
                            if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) event.currentTarget.close();
                        }}>
                        <div className={styles.imageDialogBar}>
                            <span>{project.title}</span>
                            <button type="button" aria-label={ui.close} onClick={() => dialog.current?.close()}><X size={21} aria-hidden="true" /></button>
                        </div>
                        <Image src={projectImage} alt={project.title} width={1600} height={1000} unoptimized />
                    </dialog>
                </div>}

                <div id={`${titleId}-pane-1`} role={canSwitch ? 'tabpanel' : undefined}
                    aria-labelledby={canSwitch ? `${titleId}-mode-1` : undefined} hidden={mode !== 1} className={styles.facts}>
                    <Layers3 className={styles.factsIcon} aria-hidden="true" />
                    {project.role && <div><p>{ui.role}</p><strong>{project.role}</strong></div>}
                    {project.technologies.length > 0 && <div><p>{ui.technology}</p><ul>{project.technologies.map(tech => <li key={tech}>{tech}</li>)}</ul></div>}
                    {!project.role && project.technologies.length === 0 && <div><p>{ui.completed}</p><Link className={styles.factsLink} href={project.href}>{ui.open}<ArrowUpRight size={17} aria-hidden="true" /></Link></div>}
                </div>
            </div>
            <div className={styles.projectInfo}>
                {project.description && <p className={styles.summary}>{project.description}</p>}
                <Link className={styles.openProject} href={project.href}>{ui.open}<ArrowUpRight size={19} aria-hidden="true" /></Link>
            </div>
        </article>
    );
}

export function ProjectDeck({ projects, locale }: { projects: DeckProject[]; locale: string }) {
    const uid = useId();
    const [active, setActive] = useState(0);
    const ui = locale === 'bg' ? labels.bg : labels.en;
    const current = projects[active] ?? projects[0];
    if (!current) return null;
    const multi = projects.length > 1;

    return <div className={styles.deck} data-project-deck>
        {multi && <div role="tablist" aria-label={ui.selector} className={styles.projects}>
            {projects.map((project, index) => <button type="button" role="tab" key={project.id} id={`${uid}-tab-${index}`}
                aria-controls={`${uid}-project-${index}`} aria-selected={project.id === current.id} tabIndex={project.id === current.id ? 0 : -1}
                onClick={() => setActive(index)} onKeyDown={event => tabKeys(event, index, projects.length, setActive)}>
                <span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>{project.title}
            </button>)}
        </div>}
        {multi ? projects.map((project, index) => <div key={project.id} id={`${uid}-project-${index}`} role="tabpanel"
            aria-labelledby={`${uid}-tab-${index}`} hidden={project.id !== current.id}>
            {project.id === current.id && <ProjectStage project={project} ui={ui} />}
        </div>) : <ProjectStage project={current} ui={ui} />}
    </div>;
}

export function PhotoContactSheet({ photos, locale, archiveHref }: { photos: ContactPhoto[]; locale: string; archiveHref: string }) {
    const [active, setActive] = useState(0);
    const photo = photos[active] ?? photos[0];
    const ui = locale === 'bg' ? labels.bg : labels.en;
    if (!photo) return null;

    return <figure className={styles.contactSheet}>
        <div className={styles.contactHeader}><span>{ui.photographs}</span><span aria-hidden="true">{String(active + 1).padStart(2, '0')} / {String(photos.length).padStart(2, '0')}</span></div>
        <Link href={photo.href} className={styles.contactPhoto}>
            <Image key={photo.id} src={photo.src} alt={photo.alt} width={900} height={720} unoptimized loading="lazy" />
        </Link>
        {photos.length > 1 && <div className={styles.contactThumbs} role="group" aria-label={ui.photographs}>
            {photos.map((item, index) => <button type="button" key={item.id} aria-pressed={photo.id === item.id} aria-label={item.title}
                onClick={() => setActive(index)}>
                <Image src={item.src} alt="" width={66} height={48} unoptimized loading="lazy" />
            </button>)}
        </div>}
        <figcaption className={styles.photoCaption}><span aria-live="polite">{photo.title}</span><Link href={archiveHref}>{ui.photoArchive}</Link></figcaption>
    </figure>;
}
