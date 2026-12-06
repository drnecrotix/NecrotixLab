'use client';

import Link from 'next/link';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import styles from './ProjectDeck.module.css';
import { ProjectConsole } from './ProjectConsole';

export type DeckProject = {
    id: string;
    title: string;
    href: string;
    status: { kind: 'completed' | 'ongoing'; label: string };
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
    bg: { label: 'Избрани проекти', hint: 'Плъзни или използвай клавишите за наляво и надясно, за да смениш проекта.', open: 'Виж проекта' },
    en: { label: 'Selected projects', hint: 'Swipe or use the left and right arrow keys to browse projects.', open: 'View project' },
};

export function ProjectDeck({ projects, locale }: { projects: DeckProject[]; locale: string }) {
    const track = useRef<HTMLDivElement>(null);
    const hintId = useId();
    const [active, setActive] = useState(0);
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
        track.current?.focus({ preventScroll: true });
        go(Math.max(0, Math.min(projects.length - 1, index)));
    };

    if (!current) return null;
    return <div className={styles.deck} data-project-deck>
        {multi && <p className="sr-only" id={hintId}>{ui.hint}</p>}
        <div ref={track} data-project-track className={styles.track}
            data-single={!multi} tabIndex={multi ? 0 : undefined} onKeyDown={multi ? keys : undefined}
            role={multi ? 'region' : undefined} aria-label={multi ? ui.label : undefined} aria-describedby={multi ? hintId : undefined}>
            {projects.map((project, index) => <div key={project.id} className={styles.slide}
                data-current={index === active} aria-hidden={index !== active || undefined}>
                <Link href={project.href} className={styles.projectLink} prefetch={false}
                    aria-label={ui.open + ': ' + project.title} tabIndex={index === active ? 0 : -1}
                    onClick={event => {
                        if (index === active || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
                        event.preventDefault();
                        go(index);
                    }}>
                    <ProjectConsole project={project} />
                </Link>
            </div>)}
        </div>
        <p className="sr-only" aria-live="polite" aria-atomic="true">{current.title}, {current.status.label}</p>
    </div>;
}
