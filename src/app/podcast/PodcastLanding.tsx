import Form from 'next/form';
import Image from 'next/image';
import Link from 'next/link';
import { episodeFilterHref, matchesEpisodeFilters, podcastEpisodeDestination, type normalizePodcastSettings } from '@/lib/podcast-content';
import type { loadPodcastEpisodes } from '@/lib/podcast-server';
import styles from './podcast-landing.module.css';

type Episode = Awaited<ReturnType<typeof loadPodcastEpisodes>>[number];

function Icon({ name }: { name: string }) {
    return <span className={styles.icon} style={{ maskImage: 'url(/icons/podcast/' + name + '.svg)' }} aria-hidden="true" />;
}

export function PodcastLanding({ settings, episodes, query, category, about }: {
    settings: ReturnType<typeof normalizePodcastSettings>;
    episodes: Episode[];
    query: string;
    category: string;
    about: string;
}) {
    const { landing, platforms } = settings;
    const photo = landing.photo || settings.cover;
    const topics = [...new Set(landing.topics.split('\n').map(topic => topic.trim()).filter(Boolean))].slice(0, 20);
    const external = episodes.flatMap(episode => {
        const destination = podcastEpisodeDestination(episode);
        return destination ? [{ ...episode, destination }] : [];
    });
    const filtered = external.filter(episode => matchesEpisodeFilters(episode, query, category));
    const categories = [...new Set(external.map(episode => episode.category).filter(Boolean))].sort();
    const wide = platforms.length > 4;
    const primaryPlatforms = platforms.slice(0, 6);
    const morePlatforms = platforms.slice(6);
    function platformList(items: typeof platforms) {
        return <ul role="list" className={styles.platforms}>{items.map(platform => <li key={platform.url}>
            <a href={platform.url} target="_blank" rel="noopener noreferrer">
                <span className={styles.platformMark}><Icon name={platform.icon} /></span><span>{platform.label}</span><Icon name="arrow-up-right-from-square" />
            </a>
        </li>)}</ul>;
    }
    const contact = landing.contactLabel && landing.contactUrl
        ? <Link className={styles.contact} href={landing.contactUrl}><Icon name="comment-dots" /> {landing.contactLabel}</Link>
        : null;
    const aboutPanel = landing.showAbout && (landing.aboutHeading || about || topics.length > 0) ? <section className={styles.about} aria-labelledby="podcast-about-title">
            <div>
                {landing.aboutLabel && <p className={styles.label}>{landing.aboutLabel}</p>}
                <h2 id="podcast-about-title">{landing.aboutHeading || landing.aboutLabel || 'About the show'}</h2>
                {about && <p className={styles.body}>{about}</p>}
            </div>
            {topics.length > 0 && <div className={styles.topics}>
                {landing.topicsHeading && <p className={styles.label}>{landing.topicsHeading}</p>}
                <ul role="list">{topics.map(topic => <li key={topic}>{topic}</li>)}</ul>
            </div>}
        </section> : null;
    return <div className={styles.landing}>
        <div className={styles.intro + (wide || (!platforms.length && !aboutPanel) ? ' ' + styles.introWide : '')}>
            <header className={styles.show + (!photo ? ' ' + styles.noPhoto : '')}>
                <div className={styles.showCopy}>
                    {landing.eyebrow && <p className={styles.label}>{landing.eyebrow}</p>}
                    <h1>{settings.title}</h1>
                    {settings.description && <p className={styles.description}>{settings.description}</p>}
                    {settings.host && <p className={styles.host}>Hosted by <strong>{settings.host}</strong></p>}
                </div>
                {photo && <figure className={styles.photo}>
                    <Image src={photo} alt={landing.photoAlt} fill sizes="(max-width: 530px) 29vw, (max-width: 1450px) 15vw, 220px" priority unoptimized />
                    {landing.photoCredit && <figcaption>{landing.photoCredit}</figcaption>}
                </figure>}
            </header>
            {platforms.length === 0 && aboutPanel}
            {platforms.length > 0 && <section id="listen" aria-labelledby="podcast-listen-title" className={styles.listen + (wide ? ' ' + styles.listenWide : '')}>
                <h2 id="podcast-listen-title" className={styles.sectionHeading}>{landing.listenHeading || 'Where to listen'}</h2>
                {landing.listenIntro && <p>{landing.listenIntro}</p>}
                {platformList(primaryPlatforms)}
                {morePlatforms.length > 0 && <details className={styles.morePlatforms}>
                    <summary><span className={styles.showMore}>More platforms ({morePlatforms.length})</span><span className={styles.showFewer}>Fewer platforms</span></summary>
                    {platformList(morePlatforms)}
                </details>}
            </section>}
        </div>

        {platforms.length > 0 && aboutPanel}

        {landing.showEpisodes && <section id="episodes" className={styles.episodes} aria-labelledby="landing-episodes-title">
            {external.length > 0 ? <>
                <div className={styles.episodeHeading}>
                    <h2 id="landing-episodes-title">{landing.episodesHeading || 'Episodes'}</h2>
                    <Form action="/podcast#episodes" role="search" aria-label="Episodes" className={styles.search} key={query + '|' + category}>
                        {category && <input type="hidden" name="category" value={category} />}
                        <label className={styles.searchInput}><span className="sr-only">Search episodes</span><input type="search" name="q" maxLength={200} placeholder="Search episodes" defaultValue={query} /></label>
                        <button type="submit">Search</button>
                        {query && <Link className={styles.clear} href={episodeFilterHref('', category)}>Clear search</Link>}
                    </Form>
                </div>
                {categories.length > 0 && <nav aria-label="Episode categories" className={styles.filters}>
                    <Link href={episodeFilterHref(query)} aria-current={!category ? 'true' : undefined}>All episodes</Link>
                    {categories.map(value => <Link key={value} href={episodeFilterHref(query, value)} aria-current={category === value ? 'true' : undefined}>{value}</Link>)}
                </nav>}
                {filtered.length > 0
                    ? <ul role="list" className={styles.episodeList}>{filtered.map(episode => <li key={episode.slug}>
                        <div>
                            <h3>{episode.title}</h3>
                            {(episode.category || episode.date || episode.duration) && <p className={styles.meta}>{[episode.category, episode.date, episode.duration].filter(Boolean).join(' · ')}</p>}
                            {episode.description && <p className={styles.episodeDescription}>{episode.description}</p>}
                        </div>
                        <a className={styles.contact} href={episode.destination.url} target="_blank" rel="noopener noreferrer">{episode.destination.label}<Icon name="arrow-up-right-from-square" /></a>
                    </li>)}</ul>
                    : <p className={styles.body}>No episodes match these filters. <Link className={styles.clear} href="/podcast#episodes">Clear filters</Link></p>}
                {contact && <div className={styles.followUp}>{contact}</div>}
            </> : <div className={styles.launch}>
                <div>
                    {landing.episodesHeading && <p className={styles.label}>{landing.episodesHeading}</p>}
                    <h2 id="landing-episodes-title">{landing.emptyTitle || landing.episodesHeading || 'Episodes'}</h2>
                    {landing.emptyDescription && <p className={styles.body}>{landing.emptyDescription}</p>}
                </div>
                {contact}
            </div>}
        </section>}
        {!landing.showEpisodes && contact && <div className={styles.followUp}>{contact}</div>}

        {settings.threadsBannerEnabled && settings.threadsUrl && <aside aria-label="Threads" className={styles.threads}>
            <div>
                <p className={styles.label}>Threads</p>
                <h2>{settings.threadsBannerTitle}</h2>
                <p className={styles.body}>{settings.threadsBannerDescription}</p>
                <a className={styles.contact} href={settings.threadsUrl} target="_blank" rel="noopener noreferrer">{settings.threadsBannerCta}<Icon name="arrow-up-right-from-square" /></a>
            </div>
            {settings.threadsBannerImage && <Image src={settings.threadsBannerImage} alt="" width={320} height={180} unoptimized />}
        </aside>}
    </div>;
}
