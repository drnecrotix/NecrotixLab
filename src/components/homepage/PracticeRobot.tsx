'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import styles from './PracticeMap.module.css';

const wakeDuration = 3260;

export function PracticeRobotStage({ unit, wakeLabel }: { unit: string; wakeLabel: string }) {
    const stage = useRef<HTMLDivElement>(null);
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const [awake, setAwake] = useState(false);

    const wake = useCallback(() => {
        if (timer.current !== null) return;
        setAwake(true);
        timer.current = setTimeout(() => {
            timer.current = null;
            setAwake(false);
        }, wakeDuration);
    }, []);

    useEffect(() => {
        const element = stage.current;
        if (!element || !('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const observer = new IntersectionObserver(([entry]) => {
            if (!entry?.isIntersecting || entry.intersectionRatio < .45) return;
            observer.disconnect();
            wake();
        }, { threshold: .45 });
        observer.observe(element);
        return () => observer.disconnect();
    }, [wake]);

    useEffect(() => () => {
        if (timer.current !== null) clearTimeout(timer.current);
        timer.current = null;
    }, []);

    return <div ref={stage} className={styles.stage} data-practice-stage data-awake={awake}>
        <button type="button" className={styles.robotControl} data-wake-robot aria-label={wakeLabel} onClick={wake}>
            <PracticeRobot />
        </button>
        <span className={styles.unit}>NL<span>–</span>04 <small>{unit}</small></span>
    </div>;
}

/** Layered vector sprite: deck, shadow and hard-surface robot render independently. */
function PracticeRobot() {
    return <svg className={styles.robotSvg} data-practice-robot aria-hidden="true" viewBox="0 0 416 326" fill="none" focusable="false">
        <defs>
            <linearGradient id="nl-chassis" x1="140" y1="81" x2="263" y2="242" gradientUnits="userSpaceOnUse">
                <stop stopColor="#f4e3ba" /><stop offset=".52" stopColor="#b6a281" /><stop offset="1" stopColor="#6d665c" />
            </linearGradient>
            <linearGradient id="nl-facet" x1="230" y1="105" x2="290" y2="220" gradientUnits="userSpaceOnUse">
                <stop stopColor="#646573" /><stop offset="1" stopColor="#262d3c" />
            </linearGradient>
            <linearGradient id="nl-glass" x1="162" y1="88" x2="238" y2="136" gradientUnits="userSpaceOnUse">
                <stop stopColor="#344958" /><stop offset=".55" stopColor="#172734" /><stop offset="1" stopColor="#101923" />
            </linearGradient>
            <linearGradient id="nl-deck" x1="169" y1="236" x2="257" y2="314" gradientUnits="userSpaceOnUse">
                <stop stopColor="var(--deck-light)" /><stop offset="1" stopColor="var(--deck-top)" />
            </linearGradient>
            <pattern id="nl-mesh" width="6" height="6" patternUnits="userSpaceOnUse">
                <path d="M0 6 6 0" stroke="#92afad" strokeOpacity=".16" />
            </pattern>
        </defs>

        <g className={styles.foundation}>
            <path d="M48 270 184 203 369 251 232 319Z" fill="var(--stage-ghost)" />
            <path d="M58 284 205 210m-121 81 146-74m-120 81 146-74m-121 81 146-74m-120 81 146-74M92 249l173 48m-148-61 174 49m-149-62 174 49m-149-63 176 50" stroke="var(--stage-line)" strokeOpacity=".55" />
            <path d="m75 261 130-65 150 45-130 65z" fill="url(#nl-deck)" stroke="var(--deck-edge)" />
            <path d="M75 261v11l150 46v-12z" fill="var(--deck-front)" stroke="var(--deck-edge)" />
            <path d="m225 306 130-65v11l-130 66z" fill="var(--deck-side)" stroke="var(--deck-edge)" />
            <path d="m85 264 26 8m170 14 53-26" stroke="var(--indicator)" strokeWidth="2" strokeOpacity=".78" />
            <path d="M119 253 206 209 314 242 226 286Z" stroke="var(--stage-line)" strokeDasharray="3 4" />
            <path d="M57 239l9-4m-2 9 10 3m278 30 13-7m-2-4 9 2m-183 37-9 5" stroke="var(--stage-line)" strokeWidth="1.5" />
            <ellipse cx="217" cy="251" rx="72" ry="15" fill="#060a13" opacity=".26" />
            <ellipse cx="220" cy="253" rx="59" ry="9" fill="#060a13" opacity=".37" />
        </g>

        <g className={styles.sprite} stroke="#1b2230" strokeWidth="2.1" strokeLinejoin="round">
            {/* Recessed limbs and two separate weight-bearing boots. */}
            <path d="m248 175 13-14 25 9 13 40-12 22-25-3-7-21z" fill="#343a4b" />
            <path d="m269 175 17-5 13 40-10 8-20-10z" fill="#615b63" />
            <path d="m271 196 6 16 15 3" stroke="#afa080" />
            <path d="m179 207 25-2 5 31-21 17-23-8z" fill="#424858" />
            <path d="m223 206 26-9 7 28-14 21-19-3z" fill="#34394b" />
            <path d="m159 237 27-9 25 9 1 11-27 19-30-10z" fill="url(#nl-chassis)" />
            <path d="m155 249 30 9 27-18v10l-27 17-30-10z" fill="#353849" />
            <path d="m225 230 29-8 22 9 2 10-28 17-29-8z" fill="url(#nl-facet)" />
            <path d="m221 242 28 9 29-16v7l-28 16-29-8z" fill="#222b39" />
            <path d="m165 245 14 4m51-12 15 5" stroke="#d4af79" />
            {/* Main power pack, chamfered torso and brass service panels. */}
            <path d="m227 142 30-9 21 15 1 49-20 23-25-6z" fill="url(#nl-facet)" />
            <path d="m173 158 54-19 31 16-1 48-22 26-65-17-12-30z" fill="url(#nl-facet)" />
            <path d="m173 158 54-19 31 16-55 22z" fill="#dfc79b" />
            <path d="m173 157 31 16 31 9v47l-65-17-13-29z" fill="url(#nl-chassis)" />
            <path d="m180 177 42 13v21l-42-11z" fill="#343b48" />
            <path d="m185 183 31 10v10l-31-8z" fill="#18303c" />
            <path className={styles.telemetry} d="m186 193 8 2 3-4 5 8 4-4 9 3" strokeWidth="1.6" />
            <path d="M244 183v23m5-27v21m6-25v20m-78 13 27 8" stroke="#645b54" />
            <g className={styles.robotArm} data-robot-arm>
                <path d="m160 159-17 2-23 23 1 28 20 17 20-8 6-37z" fill="url(#nl-facet)" />
                <path d="m121 184 21-23 18-2 5 17-30 16z" fill="#d0ae7c" />
                <path d="m120 184 16 8v17l24 12-19 8-20-17z" fill="url(#nl-chassis)" />
                <path d="m130 198 7 3v9m12 6 5 3" stroke="#53483d" />
                <circle cx="153" cy="170" r="3" fill="#52515b" />
            </g>
            <path d="M189 140v18l22 10 17-7v-18" fill="#424957" />
            <path d="m195 145 14 6 14-4m-27 6 13 6 13-4" stroke="#9e8e75" />
            {/* Head: distinct planes, deep optical visor, antenna and right connector. */}
            <g className={styles.robotHead}>
                <path d="m244 73 19-5 9-30" stroke="#4d4a52" strokeWidth="4" />
                <path d="m269 40 7 3 6-10-5-7-8 4z" fill="#b07c4d" />
                <path d="m146 73 52-24 61 19 24 22v43l-38 28-67-9-33-30z" fill="url(#nl-facet)" />
                <path d="m146 73 52-24 61 19 24 22-43 4-25-18-44 12z" fill="#e1cb9f" />
                <path d="m199 54 49 15-15 9-24-9-25-1z" fill="#b59161" strokeWidth="1.35" />
                <path d="m146 73 25 15 44-12 25 18 5 67-67-9-32-30z" fill="url(#nl-chassis)" />
                <path d="m240 94 43-4v43l-38 28z" fill="url(#nl-facet)" />
                <path d="m164 93 47-11 20 14 2 36-34 11-32-10-10-13z" fill="#665f56" />
                <path d="m167 97 44-10 16 12 1 29-29 10-29-8-10-12z" fill="url(#nl-glass)" />
                <path d="m167 97 44-10 16 12 1 29-29 10-29-8-10-12z" fill="url(#nl-mesh)" stroke="none" />
                <path d="m166 106 40-14 15 7" stroke="#a9c5bd" strokeOpacity=".32" strokeWidth="1.4" />
                <g className={styles.eyes}>
                    <path d="m173 112 9-2 1 8-9 2zm19-4 12-3 1 9-12 3z" />
                    <path d="m186 125 15-4" fill="none" strokeWidth="1.1" />
                </g>
                <path d="m251 107 15-7 11 5v18l-17 13-11-7z" fill="#2b3447" />
                <path d="m253 111 13-7 8 4v13l-13 9-8-5z" fill="#7c7467" />
                <path d="m258 115 10-5v7l-10 7z" fill="#293d4b" />
                <path d="m179 141 17 6 20-4m38-3 23-14m-130-32 6 4m81 45 4 11" stroke="#4e4b46" strokeWidth="1.2" />
                <path d="m223 148 5-2m-1 3 5-2" stroke="#dfbd77" strokeWidth="1.1" />
            </g>
        </g>
        <g className={styles.fx} stroke="var(--indicator)" strokeWidth="1.4">
            <path d="M113 144v16m-8-8h16m185 4v10m-5-5h10M317 104v18m-9-9h18" />
            <path d="m106 198 5-3m202 16 8 2m-43-151 8-3" strokeOpacity=".55" strokeDasharray="2 2" />
        </g>
    </svg>;
}
