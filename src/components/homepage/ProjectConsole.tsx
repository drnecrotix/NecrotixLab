import Image from 'next/image';
import type { DeckProject } from './ProjectDeck';
import styles from './ProjectDeck.module.css';

export function ProjectConsole({ project }: { project: DeckProject }) {
    const tone = Array.from(project.id).reduce((hash, char) =>
        (Math.imul(hash, 31) + (char.codePointAt(0) ?? 0)) >>> 0, 0) % 3;
    return <figure className={styles.frame} data-project-console data-rig-tone={tone}>
        <div className={styles.scene}>
            <svg viewBox="0 0 480 326" className={styles.consoleArt} fill="none" focusable="false" aria-hidden="true">
                <path d="M5 300 227 276l250 18-216 32z" fill="var(--rig-fog)" />
                <path d="m23 305 172-26m-130 32 169-27m-125 33 170-28m-80 32 142-26M45 297l262 26"
                    stroke="var(--rig-grid)" strokeWidth="1.1" />
                <g stroke="var(--rig-outline)" strokeWidth="2" strokeLinejoin="round">
                    <path d="m19 302 194-26 251 16-207 30z" fill="var(--rig-plinth)" />
                    <path d="m19 302 238 20v4L19 307z" fill="var(--rig-front)" />
                    <path d="m257 322 207-30v5l-207 29z" fill="var(--rig-side)" />
                    <path d="m173 297 46-16 84 8-46 17z" fill="var(--rig-side)" />
                    <path d="M207 265h62l-6 28-28 6-29-8z" fill="var(--rig-front)" />
                    <path d="m25 18 13-9h409l18 13-1 244-14 19-16 5H31l-17-20V35z" fill="var(--rig-ochre)" />
                    <path d="M29 19h412l15 13v236l-16 16H28l-14-14V34z" fill="var(--rig-face)" />
                    <path d="m441 19 6-10 18 13-9 10z" fill="var(--rig-plinth)" />
                    <path d="m456 32 9-10-1 244-14 19-10-1 16-16z" fill="var(--rig-side)" />
                    <path d="M27 29h413l7 7v230l-8 9H28l-7-8V37z" fill="#192532" />
                    <path d="M27 34h414v234H27z" fill="#101a22" stroke="#748991" strokeWidth="1" />
                    <path d="m35 18 7-5h35m327 0h31l6 5" stroke="var(--rig-edge)" strokeWidth="1.3" />
                    <path d="m191 279 17 0m-164 0h10m326 0h11m4 0h5" stroke="var(--rig-outline)" strokeWidth="1.1" />
                    <path d="m229 279 15 0m65 30 31-4" stroke="var(--rig-signal)" strokeWidth="1.75" />
                </g>
                <path d="M8 156v12m-5-6h10m456-25v13m-5-7h11m-20 47 7-5m-7 11 7-5"
                    stroke="var(--rig-signal)" strokeWidth="1.45" />
                <path d="m36 304 31 3m357-3 27-4" stroke="var(--rig-signal)" strokeWidth="1.5" strokeOpacity=".7" />
                <circle cx="414" cy="279" r="1.8" fill="var(--rig-signal)" />
            </svg>
            {project.images[0]
                ? <Image className={styles.screen} src={project.images[0]} alt="" width={1440} height={810} draggable={false} unoptimized loading="lazy" />
                : <div className={styles.missing}>{project.title}</div>}
        </div>
        <figcaption className={styles.consoleLabel}>
            <strong>{project.title}</strong>
            <span>{[project.status, project.kind].filter(Boolean).join(' · ')}</span>
        </figcaption>
    </figure>;
}
