'use client';

import { useLayoutEffect, useRef, type KeyboardEvent } from 'react';

export function shelfCopies<T>(items: readonly T[]) {
    const bands = items.length > 1 ? [-1, 0, 1] : [0];
    return bands.flatMap(band => items.map((item, index) => ({ item, index, band })));
}

function snapLeft(rail: HTMLDivElement, item: HTMLElement) {
    const style = getComputedStyle(rail);
    const visible = Number(style.getPropertyValue('--visible')) || 1;
    const gap = parseFloat(style.columnGap) || 0;
    const inset = Math.max(0, (rail.clientWidth - (visible * item.offsetWidth + (visible - 1) * gap)) / 2);
    return item.offsetLeft - inset;
}

function nearestItem(rail: HTMLDivElement) {
    const children = [...rail.children] as HTMLElement[];
    let closest = 0;
    let distance = Infinity;
    children.forEach((item, index) => {
        const offset = Math.abs(snapLeft(rail, item) - rail.scrollLeft);
        if (offset >= distance) return;
        distance = offset;
        closest = index;
    });
    return closest;
}

function go(rail: HTMLDivElement, index: number, behavior: ScrollBehavior) {
    const item = rail.children[index];
    if (item instanceof HTMLElement) rail.scrollTo({ left: snapLeft(rail, item), behavior });
}

export function useShelfLoop(count: number) {
    const ref = useRef<HTMLDivElement>(null);

    useLayoutEffect(() => {
        const rail = ref.current;
        if (!rail || count < 2) return;
        let timer = 0;
        let width = 0;
        let touching = false;

        const resize = () => {
            if (!rail.clientWidth || rail.clientWidth === width) return;
            width = rail.clientWidth;
            const wasLooping = rail.hasAttribute('data-shelf-loop');
            const index = wasLooping ? nearestItem(rail) % count : 0;
            const visible = Number(getComputedStyle(rail).getPropertyValue('--visible')) || 1;
            rail.toggleAttribute('data-shelf-loop', count > visible);
            if (count > visible) go(rail, count + index, 'instant');
            else if (wasLooping) rail.scrollLeft = 0;
        };
        const normalize = () => {
            if (touching || !rail.hasAttribute('data-shelf-loop')) return;
            const index = nearestItem(rail);
            if (index < count || index >= count * 2) go(rail, count + index % count, 'instant');
        };
        const fallback = () => {
            window.clearTimeout(timer);
            if (!touching) timer = window.setTimeout(normalize, 180);
        };
        const start = () => {
            touching = true;
            window.clearTimeout(timer);
        };
        const end = () => {
            touching = false;
            fallback();
        };
        resize();
        const observer = new ResizeObserver(resize);
        observer.observe(rail);
        rail.addEventListener('scrollend', normalize);
        rail.addEventListener('scroll', fallback, { passive: true });
        rail.addEventListener('touchstart', start, { passive: true });
        rail.addEventListener('touchend', end, { passive: true });
        rail.addEventListener('touchcancel', end, { passive: true });
        return () => {
            window.clearTimeout(timer);
            observer.disconnect();
            rail.removeEventListener('scrollend', normalize);
            rail.removeEventListener('scroll', fallback);
            rail.removeEventListener('touchstart', start);
            rail.removeEventListener('touchend', end);
            rail.removeEventListener('touchcancel', end);
            rail.removeAttribute('data-shelf-loop');
        };
    }, [count]);

    const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        const rail = ref.current;
        if (!rail?.hasAttribute('data-shelf-loop') || event.target !== rail) return;
        const nearest = nearestItem(rail);
        const middle = count + nearest % count;
        const index = event.key === 'ArrowLeft' ? (nearest === 0 ? middle : nearest) - 1
            : event.key === 'ArrowRight' ? (nearest === rail.children.length - 1 ? middle : nearest) + 1
            : event.key === 'Home' ? count : event.key === 'End' ? count * 2 - 1 : undefined;
        if (index === undefined) return;
        event.preventDefault();
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        go(rail, reduced ? count + index % count : index, reduced ? 'instant' : 'smooth');
    };

    const openOriginal = (index: number) => {
        const rail = ref.current;
        if (!rail?.hasAttribute('data-shelf-loop')) return;
        go(rail, count + index, 'instant');
        const original = rail.children[count + index];
        const control = original instanceof HTMLButtonElement ? original : original?.querySelector('button');
        control?.click();
    };

    return { ref, onKeyDown, openOriginal };
}
