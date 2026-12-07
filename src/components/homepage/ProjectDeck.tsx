'use client';

import Link from 'next/link';
import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import styles from './ProjectDeck.module.css';
import { ProjectConsole } from './ProjectConsole';

export type DeckProject = {
    id: string;
    title: string;
    href: string;
    status: { kind: 'completed' | 'ongoing'; label: string };
    images: string[];
    summary?: string;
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
    const count = projects.length;
    const multi = count > 1;
    const start = multi ? count : 0;
    const centralIndex = (index: number) => start + (index % Math.max(1, count));
    const [active, setActive] = useState(start);
    const [settled, setSettled] = useState(0);
    const activeSlide = useRef(start);
    const current = projects[settled] ?? projects[0];
    const ui = locale === 'bg' ? copy.bg : copy.en;
    const slides = multi ? [...projects, ...projects, ...projects] : projects;

    useLayoutEffect(() => {
        const rail = track.current;
        if (!rail || !multi) return;

        // A complete set on either side keeps native momentum and snap.
        // Once settled, jump to the visually identical position in the middle set.
        const items = Array.from(rail.children) as HTMLElement[];
        const center = (slide: HTMLElement) => slide.offsetLeft + (slide.offsetWidth - rail.clientWidth) / 2;
        let raf = 0;
        let timer = 0;
        let width = rail.clientWidth;
        let slideWidth = items[0].offsetWidth;
        let touching = false;
        const draw = () => {
            let closest = 0;
            let minimum = Infinity;
            items.forEach((slide, index) => {
                const distance = center(slide) - rail.scrollLeft;
                if (Math.abs(distance) < minimum) {
                    minimum = Math.abs(distance);
                    closest = index;
                }
                const value = Math.max(-1, Math.min(1, distance / (slide.offsetWidth || 1)));
                slide.style.setProperty('--tilt', String(value));
            });
            const focus = document.activeElement;
            if (focus !== rail && rail.contains(focus) && !items[closest]?.contains(focus)) {
                rail.focus({ preventScroll: true });
            }
            activeSlide.current = closest;
            setActive(closest);
            return closest;
        };
        const finish = () => {
            if (touching || !rail.clientWidth) return;
            const nearest = draw();
            const logical = nearest % count;
            const middle = count + logical;
            if (nearest !== middle) {
                rail.scrollTo({ left: center(items[middle]), behavior: 'instant' });
                draw();
            }
            setSettled(logical);
        };
        const scheduleFinish = () => {
            window.clearTimeout(timer);
            if (!touching) timer = window.setTimeout(finish, 180);
        };
        const frame = () => {
            cancelAnimationFrame(raf);
            raf = requestAnimationFrame(draw);
            scheduleFinish();
        };
        const touchStart = () => {
            touching = true;
            window.clearTimeout(timer);
        };
        const touchEnd = () => {
            touching = false;
            scheduleFinish();
        };
        const reposition = () => {
            const middle = count + (activeSlide.current % count);
            rail.scrollTo({ left: center(items[middle]), behavior: 'instant' });
            draw();
        };
        activeSlide.current = count;
        reposition();
        rail.addEventListener('scroll', frame, { passive: true });
        rail.addEventListener('scrollend', finish);
        rail.addEventListener('touchstart', touchStart, { passive: true });
        rail.addEventListener('touchend', touchEnd, { passive: true });
        rail.addEventListener('touchcancel', touchEnd, { passive: true });
        const observer = new ResizeObserver(() => {
            const nextWidth = rail.clientWidth;
            const nextSlideWidth = items[0].offsetWidth;
            if (width === nextWidth && slideWidth === nextSlideWidth) return;
            width = nextWidth;
            slideWidth = nextSlideWidth;
            if (width > 0 && slideWidth > 0) reposition();
        });
        observer.observe(rail);
        observer.observe(items[0]);
        return () => {
            cancelAnimationFrame(raf);
            window.clearTimeout(timer);
            observer.disconnect();
            rail.removeEventListener('scroll', frame);
            rail.removeEventListener('scrollend', finish);
            rail.removeEventListener('touchstart', touchStart);
            rail.removeEventListener('touchend', touchEnd);
            rail.removeEventListener('touchcancel', touchEnd);
        };
    }, [count, multi]);

    const go = (index: number) => {
        const rail = track.current;
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const target = rail?.children.item(reduced ? centralIndex(index) : index);
        if (!rail || !(target instanceof HTMLElement)) return;
        rail.scrollTo({
            left: target.offsetLeft + (target.offsetWidth - rail.clientWidth) / 2,
            behavior: reduced ? 'instant' : 'smooth',
        });
    };
    const keys = (event: KeyboardEvent<HTMLDivElement>) => {
        const position = activeSlide.current;
        const index = event.key === 'ArrowLeft' ? (position === 0 ? centralIndex(position) : position) - 1
            : event.key === 'ArrowRight' ? (position === slides.length - 1 ? centralIndex(position) : position) + 1
            : event.key === 'Home' ? start : event.key === 'End' ? start + count - 1 : undefined;
        if (index === undefined) return;
        event.preventDefault();
        track.current?.focus({ preventScroll: true });
        go(index);
    };

    if (!current) return null;
    return <div className={styles.deck} data-project-deck>
        {multi && <p className="sr-only" id={hintId}>{ui.hint}</p>}
        <div ref={track} data-project-track className={styles.track}
            data-single={!multi} tabIndex={multi ? 0 : undefined} onKeyDown={multi ? keys : undefined}
            role={multi ? 'region' : undefined} aria-label={multi ? ui.label : undefined} aria-describedby={multi ? hintId : undefined}>
            {slides.map((project, index) => <div key={project.id + ':' + Math.floor(index / count)} className={styles.slide}
                data-current={index === active}
                data-loop-copy={multi && (index < count || index >= count * 2) || undefined}
                aria-hidden={index !== active || undefined}>
                <Link href={project.href} className={styles.projectLink} prefetch={false}
                    aria-label={ui.open + ': ' + project.title} tabIndex={index === active ? 0 : -1}
                    aria-describedby={project.summary ? hintId + '-summary-' + index : undefined}
                    onClick={event => {
                        if (index === active || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
                        event.preventDefault();
                        go(index);
                    }}>
                    <ProjectConsole project={project} summaryId={hintId + '-summary-' + index} />
                </Link>
            </div>)}
        </div>
        <p className="sr-only" aria-live="polite" aria-atomic="true">{current.title}, {current.status.label}</p>
    </div>;
}
