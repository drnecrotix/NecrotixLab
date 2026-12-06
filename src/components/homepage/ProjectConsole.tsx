import Image from 'next/image';
import type { DeckProject } from './ProjectDeck';
import styles from './ProjectDeck.module.css';

export function ProjectConsole({ project }: { project: DeckProject }) {
    const tone = Array.from(project.id).reduce((hash, char) =>
        (Math.imul(hash, 31) + (char.codePointAt(0) ?? 0)) >>> 0, 0) % 3;
    return <figure className={styles.frame} data-project-console data-rig-tone={tone}>
        <div className={styles.scene}>
            <svg viewBox="0 0 480 262" className={styles.consoleArt} fill="none" focusable="false" aria-hidden="true">
                <path d="M22 219 215 174l244 38-167 42z" fill="var(--rig-fog)" />
                <path d="m43 223 167-49m-126 55 167-49m-124 55 167-49m-126 55 167-49m-125 56 167-49m-230 1 232 38m-182-54 233 39"
                    stroke="var(--rig-grid)" strokeWidth="1.1" />
                <g stroke="var(--rig-outline)" strokeWidth="2" strokeLinejoin="round">
                    <path d="m48 216 179-41 201 36-159 43z" fill="var(--rig-plinth)" />
                    <path d="m48 216 221 38v7L48 224z" fill="var(--rig-front)" />
                    <path d="m269 254 159-43v7l-159 43z" fill="var(--rig-side)" />
                    <path d="m142 221 70-26 99 13-65 25z" fill="var(--rig-front)" />
                    <path d="m166 213 47-18 83 11-45 19z" fill="var(--rig-ochre)" />
                    <path d="M212 167h53l-3 40-20 8-29-7z" fill="var(--rig-side)" />
                    <path d="m216 180 24 10v22l-27-6z" fill="var(--rig-front)" />
                    <path d="m105 29 20-12h243l25 18v132l-22 31-20-5-242-13-20-22V52z" fill="var(--rig-ochre)" />
                    <path d="M106 29h244l24 15-2 137-20 20H112l-23-18V48z" fill="var(--rig-face)" />
                    <path d="m350 29 18-12 25 18-19 9z" fill="var(--rig-plinth)" />
                    <path d="m374 44 19-9v132l-21 25-20 9 20-20z" fill="var(--rig-side)" />
                    <path d="M114 43h231l14 11v116l-16 12H118l-15-13V55z" fill="#192532" />
                    <path d="M116 54h230v116H116z" fill="#101a22" stroke="#748991" strokeWidth="1.15" />
                    <path d="M127 28V18h45l15 11m120 0 15-12h31" stroke="var(--rig-edge)" strokeWidth="1.45" />
                    <path d="m120 190 44 0m-34 5h16m164-5h10m5 0h8" stroke="var(--rig-outline)" strokeWidth="1.2" />
                    <path d="m229 191 14 0m60 23 14 3 21-7" stroke="var(--rig-signal)" strokeWidth="2" />
                    <path d="m69 175 22 7 11 22-21 9-27-9v-19z" fill="var(--rig-side)" />
                    <path d="m69 175 22 7-14 10-23-7z" fill="var(--rig-ochre)" />
                    <path d="m54 185 23 7 4 21-27-9z" fill="var(--rig-face)" />
                </g>
                <path d="m66 193 8 3m-7 3 8 3m316-128 8-5m-8 12 8-5m-8 12 8-5M55 150v12m-6-6h12m368-15v18m-9-9h18"
                    stroke="var(--rig-signal)" strokeWidth="1.45" />
                <path d="m62 223 35 6m282 13 30-8" stroke="var(--rig-signal)" strokeWidth="1.5" strokeOpacity=".7" />
                <circle cx="345" cy="189" r="2" fill="var(--rig-signal)" />
                <circle cx="294" cy="191" r="2" fill="var(--rig-edge)" />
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
