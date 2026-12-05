import Image from 'next/image';
import Link from 'next/link';
import { galleryItemHref, type GalleryItemSetting } from '@/lib/gallery-settings';
import { defaultHomepageContent, type HomepageContent } from '@/lib/homepage-content';
import type { PublicIdentity } from '@/lib/public-identity';
import type { PublicPost } from '@/lib/cms-posts';
import type { Project } from '@/types';
import styles from '@/components/homepage/EditorialHome.module.css';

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
        studio: 'Independent studio', index: 'Studio index', frame: 'Frame',
        bioRole: 'Developer & creator', bioIntro: 'I build websites, tools and communities. Away from the screen, I write and take photographs.', bioLink: 'Short bio & Wiki',
        headline: 'Websites & digital products.',
        intro: 'I design and build websites and tools, from my own products to projects for clients.',
        seeWork: 'View my work', contact: 'Send an inquiry', services: 'Services',
        work: 'Selected work', allWork: 'All projects', viewProject: 'View project', client: 'Client work', product: 'Independent product',
        completed: 'Completed', ongoing: 'In progress', role: 'My role',
        personal: 'Photography & poetry', poetry: 'Poetry', photography: 'Photography', readPoem: 'Read the poem',
        allPoems: 'All poems', allPhotos: 'Photography archive', journal: 'Journal', allPosts: 'All publications',
        about: 'Behind NecrotixLab', wiki: 'About me and my work', technology: 'Technical practice', exploreLab: 'Explore the lab',
        aboutSection: 'About', projectCaption: 'Featured project', photoCaption: 'From the photo archive',
    },
    bg: {
        studio: 'Независимо студио', index: 'Съдържание', frame: 'Кадър',
        bioRole: 'Разработчик и автор', bioIntro: 'Правя сайтове, инструменти и онлайн общности. Извън екрана пиша и снимам.', bioLink: 'За мен в Wiki',
        headline: 'Сайтове и дигитални продукти.',
        intro: 'Правя сайтове и инструменти. Тук събирам както собствените си продукти, така и работата си за клиенти.',
        seeWork: 'Виж работата ми', contact: 'Изпрати запитване', services: 'Услуги',
        work: 'Избрани проекти', allWork: 'Всички проекти', viewProject: 'Виж проекта', client: 'Клиентски проект', product: 'Собствен продукт',
        completed: 'Завършен', ongoing: 'В разработка', role: 'Моята роля',
        personal: 'Фотография и стихове', poetry: 'Стихове', photography: 'Фотография', readPoem: 'Прочети стихотворението',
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

function projectImage(project: Project): string {
    return imageUrl(project.image) || (project.galleryImages || []).map(imageUrl).find(Boolean) || '';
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

function selectWorks(projects: Project[], kinds?: Props['projectKinds']) {
    const completed = projects.filter(project => project.status === 'completed' && project.slug && project.title);
    const client = completed.find(project => kindFor(project, kinds) === 'client');
    const product = completed.find(project => kindFor(project, kinds) === 'product');
    const chosen = [client, product].filter((project): project is Project => Boolean(project));
    if (chosen.length < 2) {
        chosen.push(...completed.filter(project => !chosen.includes(project)).slice(0, 2 - chosen.length));
    }
    return chosen;
}

function TextLink({ href, children }: { href: string; children: React.ReactNode }) {
    return <Link className={styles.textLink} href={href}>{children}</Link>;
}

function ProjectRow({ project, kind, t }: { project: Project; kind?: ProjectKind; t: HomeCopy }) {
    const image = projectImage(project);
    const href = projectHref(project);
    return (
        <article className={styles.work}>
            <div className={styles.workText}>
                <p className={styles.kicker}>{[kind ? t[kind] : '', t.completed].filter(Boolean).join(' · ')}</p>
                <h3><Link href={href}>{project.title}</Link></h3>
                {project.description && <p className={styles.description}>{project.description}</p>}
                {project.role && <p className={styles.credit}>{t.role}: {project.role}</p>}
                <TextLink href={href}>{t.viewProject}<span className={styles.srOnly}>: {project.title}</span></TextLink>
            </div>
            {image && <Link href={href} className={styles.workImage} aria-label={t.viewProject + ': ' + project.title}>
                <Image src={image} alt="" width={840} height={540} unoptimized />
            </Link>}
        </article>
    );
}

export default function HomeClient({
    content, identity, posts, projects, galleryItems, locale = 'en', access = defaultAccess, projectKinds, links,
}: Props) {
    const t = locale === 'bg' ? copy.bg : copy.en;
    const projectList = access.projects && content.showProjects ? projects : [];
    const works = selectWorks(projectList, projectKinds);
    const heroProject = projectList.find(project => project.status === 'completed' && Boolean(project.slug && project.title) && projectImage(project));
    const photos = access.gallery && content.showGallery
        ? galleryItems.filter(item => item.creativeType === 'photography' && item.type === 'image' && item.isVisible && !item.isNsfw && item.slug && imageUrl(item.thumbnailUrl || item.mediaUrl))
        : [];
    const coverPhoto = photos[0];
    const photo = content.showHero ? photos[1] : coverPhoto;
    const journal = access.blog && content.showBlogPosts ? posts.filter(post => post.slug && post.title) : [];
    const poem = journal.find(isPoem);
    const verse = poem ? (poem.content.text?.trim().split(/\r?\n/).filter(line => line.trim()).slice(0, 4).join('\n') || poem.excerpt || '').slice(0, 360) : '';
    const otherPosts = journal.filter(post => post !== poem).slice(0, 2);
    const poemCategory = poem?.category && /^(poetry|поезия)$/i.test(poem.category.trim()) ? poem.categorySlug : '';
    const poetryHref = internalLink(links?.poetry, '/blog?category=' + encodeURIComponent(poemCategory || 'poetry'));
    const photographyHref = internalLink(links?.photography, '/gallery?kind=photography');
    const profileImage = imageUrl(identity.avatar || content.profileImage);
    const hasBio = content.showCapabilities && Boolean(content.profileDescription || identity.name);
    const visibleQuickLinks = (access.blog && content.showBlogPosts) || (access.gallery && content.showGallery) || access.wiki || content.showServicesAndLab;
    const configuredIntro = content.intro?.trim();
    const heroBody = configuredIntro && !/^hi,?\s+i[’']m dr\.?\s+necrotix\b/i.test(configuredIntro) ? configuredIntro : t.intro;
    const customProfile = content.profileDescription?.trim();
    const profileText = configuredIntro && configuredIntro !== defaultHomepageContent.intro
        ? configuredIntro
        : customProfile && customProfile !== defaultHomepageContent.profileDescription ? customProfile : t.bioIntro;
    const profileLead = profileText.length > 200 ? profileText.slice(0, 199).replace(/\s+\S*$/, '') + '…' : profileText;
    const profileRole = content.profileTitle?.trim() && content.profileTitle !== defaultHomepageContent.profileTitle ? content.profileTitle : t.bioRole;
    const bannerTitle = content.lineOne?.trim().slice(0, 48) || defaultHomepageContent.lineOne;

    return (
        <main className={styles.page} id="main-content">
            <div className={styles.wrap}>
                {content.showHero ? <header className={styles.hero} id="home-hero">
                    <div className={styles.masthead}>
                        <span className={styles.mastheadLabel}>NecrotixLab <i aria-hidden="true">/</i> {t.studio}</span>
                        <span className={styles.mastheadLabel}>{bannerTitle}</span>
                    </div>
                    <div className={styles.heroSpread}>
                        <div className={styles.heroCopy}>
                            {hasBio ? <div data-home-bio className={styles.heroBio}>
                                <p className={styles.heroRole}>{profileRole}</p>
                                <h1>{identity.name || 'Dr. Necrotix'}</h1>
                                <p className={styles.heroIntro}>{profileLead}</p>
                            </div> : <div>
                                <h1>{t.headline}</h1>
                                <p className={styles.heroIntro}>{heroBody}</p>
                            </div>}
                            <div className={styles.actions}>
                                <Link href="/contact" className={styles.primary}>{t.contact}<svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M4 12 12 4M5 4h7v7" /></svg></Link>
                                {access.projects && <Link href={works.length ? '#home-projects' : '/projects'} className={styles.secondary}>{t.seeWork}<svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M8 3v10m-4-4 4 4 4-4" /></svg></Link>}
                            </div>
                            {hasBio && access.wiki && <Link href="/wiki" className={styles.bioLink}>{t.bioLink}</Link>}
                        </div>
                        <figure data-home-cover className={styles.heroFigure}>
                            <div className={styles.banner}>
                                {coverPhoto ? <Link className={styles.bannerPhoto} href={galleryItemHref(coverPhoto.slug)} aria-label={coverPhoto.title}>
                                    <Image src={imageUrl(coverPhoto.thumbnailUrl || coverPhoto.mediaUrl)} alt="" fill sizes="(max-width: 767px) 94vw, 65vw" unoptimized priority />
                                </Link> : profileImage && hasBio ? <div className={styles.bannerPhoto}>
                                    <Image src={profileImage} alt="" fill sizes="(max-width: 767px) 94vw, 65vw" unoptimized priority />
                                </div> : heroProject ? <Link className={`${styles.bannerPhoto} ${styles.bannerProject}`} href={projectHref(heroProject)} aria-label={t.viewProject + ': ' + heroProject.title}>
                                    <Image src={projectImage(heroProject)} alt="" fill sizes="(max-width: 767px) 94vw, 65vw" unoptimized priority />
                                </Link> : null}
                                <div aria-hidden="true" data-banner-motion className={styles.bannerArt}>
                                    <svg className={styles.bannerTrace} viewBox="0 0 600 400" fill="none" preserveAspectRatio="xMidYMid slice">
                                        <path className={styles.bannerGuide} d="M24 24h34m-34 0v34m552-34h-34m34 0v34M24 376h34m-34 0v-34m552 34h-34m34 0v-34M300 24v352M24 200h552" />
                                        <path className={styles.bannerOrbit} pathLength="1" d="M54 289c-28-39 49-128 171-192s246-86 274-47c29 39-48 128-170 192S83 328 54 289Z" />
                                        <path className={styles.bannerOrbitAlt} pathLength="1" d="M121 64c35-30 143 5 241 81 99 76 150 163 115 193s-143-6-242-82C137 181 86 94 121 64Z" />
                                        <circle className={styles.bannerPoint} cx="499" cy="50" r="5" />
                                        <circle className={styles.bannerPoint} cx="121" cy="64" r="3" />
                                    </svg>
                                    <p className={styles.bannerWordmark}>Necrotix<span>Lab</span></p>
                                </div>
                            </div>
                            {coverPhoto ? <figcaption className={styles.imageCaption}><span>{t.frame} 01 / {t.photography}</span><Link href={galleryItemHref(coverPhoto.slug)}>{coverPhoto.title}</Link></figcaption> : heroProject && !(profileImage && hasBio) ?
                                <figcaption className={styles.imageCaption}><span>{t.projectCaption}</span><Link href={projectHref(heroProject)}>{heroProject.title}</Link></figcaption> : null}
                        </figure>
                    </div>
                    {visibleQuickLinks ? <nav className={styles.quickLinks} aria-label={t.index}>
                        <p aria-hidden="true">{t.index}</p>
                        {content.showServicesAndLab && <TextLink href="/services">{t.services}</TextLink>}
                        {access.blog && content.showBlogPosts && <TextLink href={poetryHref}>{t.poetry}</TextLink>}
                        {access.gallery && content.showGallery && <TextLink href={photographyHref}>{t.photography}</TextLink>}
                        {access.wiki && <TextLink href="/wiki">{t.aboutSection}</TextLink>}
                    </nav> : null}
                </header> : <h1 className={styles.srOnly}>NecrotixLab</h1>}

                {works.length > 0 && <section className={styles.section} id="home-projects" aria-labelledby="projects-title">
                    <div className={styles.sectionHeader}>
                        <h2 id="projects-title">{locale === 'bg' ? t.work : content.homeProjectsTitle || t.work}</h2>
                        <TextLink href="/projects">{t.allWork}</TextLink>
                    </div>
                    <div className={styles.workSpread}>{works.map(project => <ProjectRow key={project.id} project={project} kind={kindFor(project, projectKinds)} t={t} />)}</div>
                </section>}

                {(photo || poem) && <section className={`${styles.section} ${styles.personalSection}`} aria-labelledby="home-personal-title">
                    <div className={styles.sectionHeader}><h2 id="home-personal-title">{photo && poem ? t.personal : photo ? t.photography : t.poetry}</h2></div>
                    <div className={styles.personal}>
                        {photo && <figure className={styles.personalPhoto}>
                            <Link className={styles.photoImage} href={galleryItemHref(photo.slug)}>
                                <Image src={imageUrl(photo.thumbnailUrl || photo.mediaUrl)} alt={photo.altText || photo.title} width={900} height={720} unoptimized loading="lazy" />
                            </Link>
                            <figcaption className={styles.imageCaption}><span>{photo.title}</span><TextLink href={photographyHref}>{t.allPhotos}</TextLink></figcaption>
                        </figure>}
                        {poem && <article className={styles.poem}>
                            <p className={styles.kicker}>{t.poetry}</p>
                            <h3><Link href={postHref(poem)}>{poem.title}</Link></h3>
                            {verse && <blockquote>{verse}</blockquote>}
                            <div className={styles.inlineLinks}><TextLink href={postHref(poem)}>{t.readPoem}</TextLink><TextLink href={poetryHref}>{t.allPoems}</TextLink></div>
                        </article>}
                    </div>
                </section>}

                {otherPosts.length > 0 && <section className={styles.section} aria-labelledby="home-journal-title">
                    <div className={styles.sectionHeader}><h2 id="home-journal-title">{locale === 'bg' ? t.journal : content.homeBlogTitle || t.journal}</h2><TextLink href="/blog">{t.allPosts}</TextLink></div>
                    <ul className={styles.journal} role="list">
                        {otherPosts.map(post => <li key={post.id}><Link href={postHref(post)}>{post.title}</Link><span>{post.category || post.typeLabel}</span></li>)}
                    </ul>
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

                {(content.showServicesAndLab || content.showEngineering) && <section className={styles.section} aria-labelledby="home-lab-title">
                    <div className={styles.sectionHeader}><h2 id="home-lab-title">{t.technology}</h2></div>
                    <div className={styles.serviceLinks}>
                        {content.showServicesAndLab && <TextLink href="/services">{t.services}</TextLink>}
                        {content.showServicesAndLab && <TextLink href="/lab">{t.exploreLab}</TextLink>}
                        {content.showEngineering && <TextLink href={internalLink(content.engineeringButtonUrl, '/services#engineering')}>{content.engineeringButtonLabel || 'CAD & CNC'}</TextLink>}
                    </div>
                </section>}
            </div>
        </main>
    );
}
