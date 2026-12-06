'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, ArrowUpRight, Maximize2, X } from 'lucide-react';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import styles from './ProjectDeck.module.css';

export type DeckProject = {
    id: string;
    title: string;
    href: string;
    description: string;
    kind?: string;
    status: string;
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

const copy = {
    bg: {
        label: 'Избрани проекти', prev: 'Предишен проект', next: 'Следващ проект',
        hint: 'Плъзни наляво или надясно', open: 'Виж проекта', all: 'Всички проекти',
        zoom: 'Увеличи кадъра', close: 'Затвори', role: 'Роля', shot: 'Кадър', tech: 'Технологии',
    },
    en: {
        label: 'Selected projects', prev: 'Previous project', next: 'Next project',
        hint: 'Swipe or scroll sideways', open: 'View project', all: 'All projects',
        zoom: 'Enlarge image', close: 'Close', role: 'Role', shot: 'Image', tech: 'Tech stack',
    },
};

const number = (index: number) => String(index + 1).padStart(2, '0');

export function ProjectDeck({ projects, locale }: { projects: DeckProject[]; locale: string }) {
    const trackId = useId();
    const track = useRef<HTMLDivElement>(null);
    const dialog = useRef<HTMLDialogElement>(null);
    const zoom = useRef<HTMLButtonElement>(null);
    const [active, setActive] = useState(0);
    const [shot, setShot] = useState(0);
    const current = projects[active] ?? projects[0];
    const ui = locale === 'bg' ? copy.bg : copy.en;
    const multi = projects.length > 1;

    useEffect(() => {
        const rail = track.current;
        if (!rail) return;
        const slides = Array.from(rail.children) as HTMLElement[];
        let raf = 0;
        const draw = () => {
            const middle = rail.scrollLeft + rail.clientWidth / 2;
            let closest = 0;
            let minimum = Infinity;
            const offsets = slides.map((slide, index) => {
                const distance = slide.offsetLeft + slide.offsetWidth / 2 - middle;
                if (Math.abs(distance) < minimum) {
                    minimum = Math.abs(distance);
                    closest = index;
                }
                return Math.max(-1, Math.min(1, distance / (slide.offsetWidth || 1)));
            });
            offsets.forEach((value, index) => slides[index].style.setProperty('--tilt', String(value)));
            setActive(closest);
        };
        const frame = () => {
            cancelAnimationFrame(raf);
            raf = requestAnimationFrame(draw);
        };
        draw();
        rail.addEventListener('scroll', frame, { passive: true });
        const observer = new ResizeObserver(frame);
        observer.observe(rail);
        return () => {
            cancelAnimationFrame(raf);
            observer.disconnect();
            rail.removeEventListener('scroll', frame);
        };
    }, [projects.length]);

    const go = (index: number) => {
        const rail = track.current;
        const target = rail?.children.item(index);
        if (!rail || !(target instanceof HTMLElement)) return;
        rail.scrollTo({
            left: target.offsetLeft + (target.offsetWidth - rail.clientWidth) / 2,
            behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        });
    };
    const keys = (event: KeyboardEvent<HTMLDivElement>) => {
        const index = event.key === 'ArrowLeft' ? active - 1 : event.key === 'ArrowRight' ? active + 1
            : event.key === 'Home' ? 0 : event.key === 'End' ? projects.length - 1 : undefined;
        if (index === undefined) return;
        event.preventDefault();
        go(Math.max(0, Math.min(projects.length - 1, index)));
    };

    if (!current) return null;
    const image = current.images[0];
    return <div className={styles.deck} data-project-deck>
        {multi && <div className={styles.console}>
            <p>{ui.hint}</p>
            <div className={styles.controls}>
                <button type="button" aria-controls={trackId} aria-label={ui.prev} aria-disabled={active === 0} onClick={() => go(active - 1)}><ArrowLeft size={20} aria-hidden="true" /></button>
                <span aria-hidden="true">{number(active)} / {String(projects.length).padStart(2, '0')}</span>
                <button type="button" aria-controls={trackId} aria-label={ui.next} aria-disabled={active === projects.length - 1} onClick={() => go(active + 1)}><ArrowRight size={20} aria-hidden="true" /></button>
            </div>
        </div>}
        <div id={trackId} ref={track} data-project-track className={styles.track}
            data-single={!multi} tabIndex={multi ? 0 : undefined} onKeyDown={multi ? keys : undefined}
            role={multi ? 'region' : undefined} aria-label={multi ? ui.label : undefined}>
            {projects.map((project, index) => <div key={project.id} className={styles.slide}
                data-current={index === active} aria-hidden="true">
                <figure className={styles.frame}>
                    <span className={styles.frameHeader}><span>{number(index)}</span><span>{project.title}</span><span aria-hidden="true">✦</span></span>
                    {project.images[0] ? <Image src={project.images[0]} alt="" width={1440} height={810} draggable={false} unoptimized loading="lazy" />
                        : <div className={styles.missing}>{project.title}</div>}
                </figure>
            </div>)}
        </div>
        <div className={styles.readout} data-project-readout>
            <div className={styles.identity}>
                <p className={styles.kind}>{[current.status, current.kind].filter(Boolean).join(' / ')}</p>
                <h3 aria-live="polite" aria-atomic="true">{current.title}</h3>
            </div>
            <div className={styles.facts} key={current.id}>
                {current.description && <p>{current.description}</p>}
                {current.role && <p className={styles.role}><span>{ui.role}</span>{current.role}</p>}
                {current.technologies.length > 0 && <ul aria-label={ui.tech}>{current.technologies.map(tech => <li key={tech}>{tech}</li>)}</ul>}
            </div>
            <div className={styles.actions}>
                <Link href={current.href}>{ui.open}<ArrowUpRight size={17} aria-hidden="true" /></Link>
                {image && <button type="button" ref={zoom} aria-haspopup="dialog" onClick={() => { setShot(0); dialog.current?.showModal(); }}>
                    {ui.zoom}<Maximize2 size={16} aria-hidden="true" />
                </button>}
                <Link href="/projects">{ui.all}<ArrowUpRight size={17} aria-hidden="true" /></Link>
            </div>
        </div>
        <dialog ref={dialog} className={styles.dialog} aria-label={image ? current.title : undefined} onClose={() => zoom.current?.focus()}
            onClick={event => {
                if (event.target !== event.currentTarget) return;
                const rect = event.currentTarget.getBoundingClientRect();
                if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) event.currentTarget.close();
            }}>
            {image && <><div className={styles.dialogBar}><span>{current.title}</span>
                <button type="button" aria-label={ui.close} onClick={() => dialog.current?.close()}><X size={21} aria-hidden="true" /></button>
            </div>
            <Image src={current.images[shot] ?? image} alt={current.title} width={1600} height={900} unoptimized loading="lazy" />
            {current.images.length > 1 && <div className={styles.shots}>{current.images.map((url, index) =>
                <button key={url} type="button" aria-pressed={shot === index} aria-label={ui.shot + ' ' + (index + 1)} onClick={() => setShot(index)}>{number(index)}</button>)}</div>}
            </>}
        </dialog>
    </div>;
}
