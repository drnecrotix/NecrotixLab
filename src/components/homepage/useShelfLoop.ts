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
        let drag: { id: number; x: number; left: number; active: boolean } | null = null;
        let suppressClick = false;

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
            if (touching || drag?.active || !rail.hasAttribute('data-shelf-loop')) return;
            const index = nearestItem(rail);
            if (index < count || index >= count * 2) go(rail, count + index % count, 'instant');
        };
        const fallback = () => {
            window.clearTimeout(timer);
            if (!touching && !drag?.active) timer = window.setTimeout(normalize, 180);
        };
        const start = () => {
            touching = true;
            window.clearTimeout(timer);
        };
        const end = () => {
            touching = false;
            fallback();
        };
        const mouseDown = (event: PointerEvent) => {
            if (drag) return;
            suppressClick = false;
            if (event.pointerType !== 'mouse' || event.button !== 0 || !rail.hasAttribute('data-shelf-loop')) return;
            drag = { id: event.pointerId, x: event.clientX, left: rail.scrollLeft, active: false };
        };
        const mouseMove = (event: PointerEvent) => {
            if (!drag || drag.id !== event.pointerId) return;
            const delta = event.clientX - drag.x;
            if (!drag.active) {
                if (Math.abs(delta) < 6) return;
                drag.active = true;
                suppressClick = true;
                window.clearTimeout(timer);
                rail.setAttribute('data-shelf-drag', '');
                rail.setPointerCapture(event.pointerId);
            }
            event.preventDefault();
            rail.scrollLeft = drag.left - delta;
        };
        const endDrag = (event?: PointerEvent) => {
            if (!drag || (event && drag.id !== event.pointerId)) return;
            const { id, active } = drag;
            drag = null;
            if (!active) return;
            const nearest = nearestItem(rail);
            if (rail.hasPointerCapture(id)) rail.releasePointerCapture(id);
            rail.removeAttribute('data-shelf-drag');
            if (!rail.hasAttribute('data-shelf-loop')) return;
            const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            go(rail, reduced ? count + nearest % count : nearest, reduced ? 'instant' : 'smooth');
            fallback();
        };
        const cancelDrag = () => endDrag();
        const cancelNativeDrag = (event: DragEvent) => {
            if (rail.hasAttribute('data-shelf-loop')) event.preventDefault();
        };
        const cancelDraggedClick = (event: MouseEvent) => {
            if (!suppressClick || event.detail === 0) return;
            suppressClick = false;
            event.preventDefault();
            event.stopImmediatePropagation();
        };
        resize();
        const observer = new ResizeObserver(resize);
        observer.observe(rail);
        rail.addEventListener('scrollend', normalize);
        rail.addEventListener('scroll', fallback, { passive: true });
        rail.addEventListener('touchstart', start, { passive: true });
        rail.addEventListener('touchend', end, { passive: true });
        rail.addEventListener('touchcancel', end, { passive: true });
        rail.addEventListener('pointerdown', mouseDown);
        rail.addEventListener('lostpointercapture', endDrag);
        rail.addEventListener('click', cancelDraggedClick, true);
        rail.addEventListener('dragstart', cancelNativeDrag);
        window.addEventListener('pointermove', mouseMove);
        window.addEventListener('pointerup', endDrag);
        window.addEventListener('pointercancel', endDrag);
        window.addEventListener('blur', cancelDrag);
        return () => {
            window.clearTimeout(timer);
            observer.disconnect();
            rail.removeEventListener('scrollend', normalize);
            rail.removeEventListener('scroll', fallback);
            rail.removeEventListener('touchstart', start);
            rail.removeEventListener('touchend', end);
            rail.removeEventListener('touchcancel', end);
            rail.removeEventListener('pointerdown', mouseDown);
            rail.removeEventListener('lostpointercapture', endDrag);
            rail.removeEventListener('click', cancelDraggedClick, true);
            rail.removeEventListener('dragstart', cancelNativeDrag);
            window.removeEventListener('pointermove', mouseMove);
            window.removeEventListener('pointerup', endDrag);
            window.removeEventListener('pointercancel', endDrag);
            window.removeEventListener('blur', cancelDrag);
            rail.removeAttribute('data-shelf-drag');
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
