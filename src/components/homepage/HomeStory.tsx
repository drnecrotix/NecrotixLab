import { ProjectDeck, type DeckProject } from './ProjectDeck';
import { StudioHeading } from './StudioHeading';
import styles from './HomeStory.module.css';

export function HomeStory({ projects, locale }: { projects: DeckProject[]; locale: string }) {
    if (!projects.length) return null;

    return <section tabIndex={-1} id="home-projects" aria-labelledby="projects-title" className={styles.work}>
        <StudioHeading id="projects-title" title={locale === 'bg' ? 'Проекти' : 'Projects'} tone="projects" />
        <ProjectDeck projects={projects} locale={locale} />
    </section>;
}
