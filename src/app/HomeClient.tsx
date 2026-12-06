import Image from 'next/image';
import Link from 'next/link';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { galleryItemHref, type GalleryItemSetting } from '@/lib/gallery-settings';
import type { HomepageContent } from '@/lib/homepage-content';
import type { PublicIdentity } from '@/lib/public-identity';
import type { PublicPost } from '@/lib/cms-posts';
import type { Project } from '@/types';
import styles from '@/components/homepage/EditorialHome.module.css';
import { HeroVisual } from '@/components/sections/HeroVisual';
import { HomeStory } from '@/components/homepage/HomeStory';
import { PracticeMap } from '@/components/homepage/PracticeMap';
import { JournalShelf } from '@/components/homepage/JournalShelf';
import { JournalPostcard, type JournalPhoto } from '@/components/homepage/JournalPostcard';
import { plainTextFromHtml } from '@/lib/reading-time';
import rail from '@/components/homepage/JournalShelf.module.css';

type ProjectKind = 'client' | 'product';

type Props = {
    content: HomepageContent;
    identity: PublicIdentity;
    posts: PublicPost[];
    projects: Project[];
    galleryItems: GalleryItemSetting[];
    locale?: string;
    access?: { blog: boolean; gallery: boolean; wiki: boolean; projects: boolean };
    projectKinds?: Record<string, ProjectKind>;
    links?: { poetry?: string; photography?: string };
};

const copy = {
    en: {
        studio: 'Independent digital studio',
        headline: 'Websites & digital products.',
        intro: 'I build websites, tools and digital products, and work directly with the people who use them.',
        seeWork: 'View my work', contact: 'Send an inquiry', services: 'Services',
        work: 'Selected work', allWork: 'All projects', viewProject: 'View project', client: 'Client work', product: 'Independent product',
        completed: 'Completed', ongoing: 'In progress', role: 'My role',
        personal: 'Away from the code', poetry: 'Poetry', photography: 'Photography', readPoem: 'Read the poem',
        allPoems: 'All poems', allPhotos: 'Photography archive', journal: 'Journal', allPosts: 'All publications',
        about: 'Behind NecrotixLab', wiki: 'About me and my work', technology: 'Technical practice', exploreLab: 'Explore the lab',
        aboutSection: 'About', projectCaption: 'Featured project', photoCaption: 'From the photo archive',
    },
    bg: {
        studio: 'Независимо дигитално студио',
        headline: 'Сайтове и дигитални продукти.',
        intro: 'Създавам сайтове, инструменти и дигитални продукти и работя пряко с хората, които ги използват.',
        seeWork: 'Виж работата ми', contact: 'Изпрати запитване', services: 'Услуги',
        work: 'Избрани проекти', allWork: 'Всички проекти', viewProject: 'Виж проекта', client: 'Клиентски проект', product: 'Собствен продукт',
        completed: 'Завършен', ongoing: 'В разработка', role: 'Моята роля',
        personal: 'Далеч от кода', poetry: 'Стихове', photography: 'Фотография', readPoem: 'Прочети стихотворението',
        allPoems: 'Всички стихове', allPhotos: 'Всички фотографии', journal: 'Дневник', allPosts: 'Всички публикации',
        about: 'Зад NecrotixLab', wiki: 'За мен и работата ми', technology: 'Техническа работа', exploreLab: 'Виж лабораторията',
        aboutSection: 'За мен', projectCaption: 'Избран проект', photoCaption: 'От фотоархива',
    },
} as const;

type HomeCopy = typeof copy[keyof typeof copy];
const defaultAccess = { blog: true, gallery: true, wiki: true, projects: true };

function imageUrl(value: unknown): string {
    if (typeof value !== 'string') return '';
    const raw = value.trim();
    if (raw.startsWith('/') && !raw.startsWith('//') && !raw.includes('\\')) return raw;
    try {
        const url = new URL(raw);
        return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
    } catch { return ''; }
}

function internalLink(value: string | undefined, fallback: string): string {
    return value?.startsWith('/') && !value.startsWith('//') && !value.includes('\\') ? value : fallback;
}

function kindFor(project: Project, kinds?: Props['projectKinds']): ProjectKind | undefined {
    if (kinds?.[project.slug]) return kinds[project.slug];
    const label = project.category?.trim().toLowerCase();
    if (['client', 'client work', 'client project', 'freelance', 'клиентски проект'].includes(label || '')) return 'client';
    if (['product', 'independent product', 'own products', 'собствен продукт'].includes(label || '')) return 'product';
    if (project.slug === 'bg-gamer' || project.slug === 'quiz-cat') return 'product';
    return undefined;
}

function projectHref(project: Project) {
    return '/projects/' + encodeURIComponent(project.slug);
}

function postHref(post: PublicPost) {
    return '/blog/' + encodeURIComponent(post.slug);
}

function isPoem(post: PublicPost) {
    return post.type === 'POETRY' || post.categorySlug === 'poetry' || post.typeSlug === 'poetry';
}

function shortExcerpt(raw: string, limit: number) {
    const source = raw.trim();
    if (source.length <= limit) return source;
    const clipped = source.slice(0, limit + 1).replace(/\s+\S*$/u, '').trimEnd();
    return (clipped || source.slice(0, limit)) + '…';
}

function journalExcerpt(post: PublicPost) {
    const html = post.content.html || '';
    const lines = post.content.text
        ? post.content.text.split(/\r?\n/)
        : isPoem(post) ? html.split(/<br\s*\/?>|<\/p>/i).map(plainTextFromHtml) : [];
    const verse = lines.map(line => line.trim()).filter(Boolean);
    const quote = html.match(/<blockquote\b[^>]*>([\s\S]*?)<\/blockquote>/i)?.[1];
    const raw = verse.length
        ? verse.slice(0, 4).join('\n')
        : (quote && plainTextFromHtml(quote)) || post.excerpt.trim() || plainTextFromHtml(html);
    return shortExcerpt(raw, 320);
}

function selectWorks(projects: Project[], kinds?: Props['projectKinds']) {
    const completed = projects.filter(project => project.status === 'completed' && project.slug && project.title);
    const client = completed.find(project => kindFor(project, kinds) === 'client');
    const product = completed.find(project => kindFor(project, kinds) === 'product');
    const chosen = [client, product].filter((project): project is Project => Boolean(project));
    const ongoing = projects.filter(project => project.status === 'ongoing' && project.slug && project.title);
    return [...chosen, ...completed.filter(project => !chosen.includes(project)), ...ongoing].slice(0, 5);
}

function TextLink({ href, children }: { href: string; children: React.ReactNode }) {
    return <Link className={styles.textLink} href={href}>{children}</Link>;
}

function SectionHeading({ id, index, title, action }: { id: string; index: number; title: string; action?: React.ReactNode }) {
    return <div className={styles.sectionHeader}>
        <div className={styles.sectionTitle}>
            <span className={styles.sectionMark} aria-hidden="true">{String(index).padStart(2, '0')}<ArrowDownRight size={14} /></span>
            <h2 id={id}>{title}</h2>
        </div>
        {action}
    </div>;
}

export default function HomeClient({
    content, identity, posts, projects, galleryItems, locale = 'en', access = defaultAccess, projectKinds, links,
}: Props) {
    const t = locale === 'bg' ? copy.bg : copy.en;
    const projectList = access.projects && content.showProjects ? projects : [];
    const works = selectWorks(projectList, projectKinds).map(project => {
        const kind = kindFor(project, projectKinds);
        return {
            id: project.id, title: project.title, href: projectHref(project), description: project.description,
            kind: kind ? t[kind] : undefined, status: project.status === 'completed' ? t.completed : t.ongoing, role: project.role,
            images: [...new Set([project.image, ...(project.galleryImages || [])].map(imageUrl).filter(Boolean))].slice(0, 4),
            technologies: [...new Set(project.techStack || [])].filter(Boolean).slice(0, 8),
        };
    });
    const photos = access.gallery && content.showGallery
        ? galleryItems.filter(item => item.creativeType === 'photography' && item.type === 'image' && item.isVisible && !item.isNsfw && item.slug && imageUrl(item.thumbnailUrl || item.mediaUrl))
        : [];
    const journal = access.blog && content.showBlogPosts ? posts.filter(post => post.slug && post.title) : [];
    const poem = journal.find(isPoem);
    const journalSelection = poem ? [poem, ...journal.filter(post => post !== poem)] : journal;
    const books = journalSelection.map(post => ({
        title: post.title, href: postHref(post), label: isPoem(post) ? t.poetry : post.category || post.typeLabel,
        excerpt: journalExcerpt(post), verse: isPoem(post),
    }));
    const postcards: JournalPhoto[] = photos.map(photo => ({
            title: photo.title, href: galleryItemHref(photo.slug), excerpt: shortExcerpt(photo.story, 390), alt: photo.altText || photo.title,
            cover: imageUrl(photo.thumbnailUrl) || imageUrl(photo.mediaUrl),
            src: imageUrl(photo.mediaUrl) || imageUrl(photo.thumbnailUrl),
        }));
    const photographyHref = internalLink(links?.photography, '/gallery?kind=photography');
    const profileImage = imageUrl(identity.avatar || content.profileImage);
    const hasBio = content.showCapabilities && Boolean(content.profileDescription || identity.name);
    const hasJournal = books.length > 0;
    const hasPhotography = postcards.length > 0;
    const journalTitle = locale === 'bg' ? t.journal : content.homeBlogTitle || t.journal;
    const collectionTitle = hasJournal
        ? hasPhotography ? journalTitle + (locale === 'bg' ? ' и ' : ' & ') + (locale === 'bg' ? 'фотография' : t.photography) : journalTitle
        : hasPhotography ? t.photography : '';
    const hasLab = content.showServicesAndLab || content.showEngineering;
    const sections = [
        works.length > 0 && 'projects', collectionTitle && 'journal', hasLab && 'lab',
    ].filter(Boolean);
    const number = (section: string) => sections.indexOf(section) + 1;
    const hasBelowHero = sections.length > 0;
    const directory = [
        content.showServicesAndLab && { href: '/services', label: t.services, kind: 'services' as const },
        content.showServicesAndLab && { href: '/lab', label: t.exploreLab, kind: 'lab' as const },
        content.showEngineering && { href: internalLink(content.engineeringButtonUrl, '/services#engineering'), label: content.engineeringButtonLabel || 'CAD & CNC', kind: 'engineering' as const },
        access.wiki && { href: '/wiki', label: t.wiki, kind: 'wiki' as const },
    ].filter(entry => entry !== false);

    return (
        <main className={styles.page} id="main-content">
            {content.showHero ? <HeroVisual
                content={content}
                identity={identity}
                locale={locale}
                scrollHref={hasBelowHero ? '#home-content' : undefined}
                canShowWorkspace={access.projects}
            /> : <h1 className={styles.srOnly}>NecrotixLab</h1>}
            <div className={styles.wrap} id="home-content" tabIndex={-1}>
                <HomeStory projects={works} collectionLabel={collectionTitle} locale={locale} />

                {collectionTitle && <section id="home-journal" tabIndex={-1} className={styles.section} aria-labelledby="home-journal-title">
                    <SectionHeading id="home-journal-title" index={number('journal')} title={collectionTitle} action={
                        <div className={styles.collectionLinks}>
                            {hasJournal && <TextLink href="/blog">{t.allPosts}<ArrowUpRight size={16} aria-hidden="true" /></TextLink>}
                            {hasPhotography && <TextLink href={photographyHref}>{t.allPhotos}<ArrowUpRight size={16} aria-hidden="true" /></TextLink>}
                        </div>
                    } />
                    {hasJournal && <JournalShelf books={books} locale={locale} />}
                    {hasPhotography && <div id="home-photography" tabIndex={-1} className={styles.postcardGroup}>
                        <div className={rail.shelf}>
                            <div data-photo-track className={rail.bookTrack + ' ' + styles.photoTrack}
                                role="group" aria-label={t.photography} tabIndex={postcards.length > 1 ? 0 : undefined}>
                                {postcards.map((item, index) => <JournalPostcard key={item.href} photo={item} locale={locale} index={index} />)}
                            </div>
                        </div>
                    </div>}
                </section>}

                {hasBio && !content.showHero && <section className={styles.section} aria-labelledby="home-about-title">
                    <div className={styles.bio}>
                        {profileImage && <Image src={profileImage} alt="" width={280} height={280} className={styles.portrait} unoptimized loading="lazy" />}
                        <div>
                            <p className={styles.kicker}>{t.about}</p>
                            <h2 id="home-about-title">{identity.name || 'Dr. Necrotix'}</h2>
                            {content.profileDescription && <p className={styles.description}>{content.profileDescription}</p>}
                            {access.wiki && <TextLink href="/wiki">{t.wiki}</TextLink>}
                        </div>
                    </div>
                </section>}

                {hasLab && <section className={styles.section} aria-labelledby="home-lab-title">
                    <SectionHeading id="home-lab-title" index={number('lab')} title={t.technology} />
                    <PracticeMap entries={directory} locale={locale} />
                </section>}
            </div>
        </main>
    );
}
