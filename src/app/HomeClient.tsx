import Image from 'next/image';
import Link from 'next/link';
import { ArrowDown, ArrowRight, ArrowUpRight, Aperture, BookOpen, Braces, Code2, FileText, Github, Instagram, Linkedin, MessageCircle, Plus } from 'lucide-react';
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
        bioRole: 'Developer & creator', bioIntro: 'I build websites, tools and communities. Away from the screen, I write and take photographs.', bioLink: 'Full profile in Wiki', profile: 'About the founder', stage: 'Project preview', subtitle: 'Client work and independent products, from first idea through launch.',
        headline: 'Websites and digital products',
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
        bioRole: 'Разработчик и автор', bioIntro: 'Правя сайтове, инструменти и онлайн общности. Извън екрана пиша и снимам.', bioLink: 'Пълен профил в Wiki', profile: 'Кой стои зад студиото', stage: 'Преглед на проекта', subtitle: 'Разработки за клиенти и собствени продукти. От първата идея до пускането.',
        headline: 'Сайтове и дигитални продукти',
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
    const photo = photos[0];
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
    const buildHref = access.projects ? works.length ? '#home-projects' : '/projects' : undefined;
    const creativeHref = photo || poem ? '#home-creative' : access.gallery && content.showGallery ? photographyHref : access.blog && content.showBlogPosts ? poetryHref : undefined;
    const buildWord = (content.lineThreePrefix || 'BUILD').trim().slice(0, 24);
    const createWord = (content.lineThreeSuffix || 'CREATE').trim().slice(0, 24);
    const socialLinks = [
        { label: 'GitHub', href: imageUrl(identity.githubUrl), Icon: Github },
        { label: 'LinkedIn', href: imageUrl(identity.linkedinUrl), Icon: Linkedin },
        { label: 'Instagram', href: imageUrl(identity.instagramUrl), Icon: Instagram },
        { label: 'Discord', href: imageUrl(identity.discordUrl), Icon: MessageCircle },
    ].filter(({ href }) => href.startsWith('https://'));

    return (
        <main className={styles.page} id="main-content">
            <div className={styles.wrap}>
                {content.showHero ? <header className={styles.hero} id="home-hero">
                    <div className={styles.heroSpread}>
                        <div className={styles.heroCopy}>
                            <p className={styles.studioLabel}><Braces aria-hidden="true" size={19} /><strong>NecrotixLab</strong><span>{t.studio}</span></p>
                            <h1>{t.headline}</h1>
                            <p className={styles.heroIntro}>{hasBio ? t.subtitle : heroBody}</p>
                            <div className={styles.actions}>
                                <Link href="/contact" className={styles.primary}>{t.contact}<ArrowUpRight aria-hidden="true" size={17} /></Link>
                                {access.projects && <Link href={works.length ? '#home-projects' : '/projects'} className={styles.secondary}>{t.seeWork}<ArrowDown aria-hidden="true" size={17} /></Link>}
                            </div>
                            {hasBio && <details className={styles.studioProfile} data-home-bio>
                                <summary>
                                    <span><strong>{identity.name || 'Dr. Necrotix'}</strong><small>{t.profile}</small></span>
                                    <Plus className={styles.profileToggle} aria-hidden="true" size={20} />
                                </summary>
                                <div className={styles.profileContent}>
                                    <p className={styles.heroRole}>{profileRole}</p>
                                    <p>{profileLead}</p>
                                    {(socialLinks.length > 0 || access.wiki) && <div className={styles.profileLinks}>
                                        {socialLinks.map(({ Icon, href, label }) => <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} title={label}><Icon size={18} aria-hidden="true" /></a>)}
                                        {access.wiki && <Link href="/wiki">{t.bioLink}<ArrowUpRight aria-hidden="true" size={15} /></Link>}
                                    </div>}
                                </div>
                            </details>}
                        </div>
                        <div data-home-cover className={styles.studioStage}>
                            <div aria-hidden="true" data-banner-motion className={styles.stageTrace}>
                                <svg viewBox="0 0 640 480" preserveAspectRatio="xMidYMid slice" fill="none">
                                    <path d="M-60 397H61l65-65h60l110-110h333m-41-57H457l-53 53h-75l-61 61H94l-58 58h-96m443-233h-90l-60 60h-91l-102 102H-60" />
                                    <path data-studio-pulse d="M-60 397H61l65-65h60l110-110h333" pathLength="1" />
                                </svg>
                            </div>
                            <div className={styles.stageTitle}>
                                <span>{content.lineOne?.trim().slice(0, 48) || 'DIGITAL LAB'}</span>
                                <div>
                                    {buildHref ? <Link href={buildHref}>{buildWord}<ArrowUpRight aria-hidden="true" size={16} /></Link> : <strong>{buildWord}</strong>}
                                    {creativeHref ? <Link href={creativeHref}>{createWord}<ArrowUpRight aria-hidden="true" size={16} /></Link> : <strong>{createWord}</strong>}
                                </div>
                            </div>
                            {heroProject ? <Link className={styles.stageWindow} href={projectHref(heroProject)} aria-label={t.viewProject + ': ' + heroProject.title}>
                                <div className={styles.windowBar}>
                                    <span className={styles.windowControls} aria-hidden="true"><i /><i /><i /></span>
                                    <span>{t.stage}</span><ArrowUpRight size={17} aria-hidden="true" />
                                </div>
                                <div className={styles.stageMedia}>
                                    <Image src={projectImage(heroProject)} alt="" fill sizes="(max-width: 767px) 84vw, 48vw" unoptimized priority />
                                </div>
                                <div className={styles.windowFooter}><strong>{heroProject.title}</strong><span>{t.viewProject} <ArrowRight size={15} aria-hidden="true" /></span></div>
                            </Link> : <div className={styles.stageFallback} aria-hidden="true">
                                <Braces size={60} strokeWidth={1.2} />
                                <strong>NecrotixLab</strong>
                            </div>}
                        </div>
                    </div>
                    {visibleQuickLinks ? <nav className={styles.quickLinks} aria-label={t.index}>
                        {content.showServicesAndLab && <Link href="/services"><Code2 aria-hidden="true" size={18} />{t.services}</Link>}
                        {access.blog && content.showBlogPosts && <Link href={poetryHref}><FileText aria-hidden="true" size={18} />{t.poetry}</Link>}
                        {access.gallery && content.showGallery && <Link href={photographyHref}><Aperture aria-hidden="true" size={18} />{t.photography}</Link>}
                        {access.wiki && <Link href="/wiki"><BookOpen aria-hidden="true" size={18} />Wiki</Link>}
                    </nav> : null}
                </header> : <h1 className={styles.srOnly}>NecrotixLab</h1>}

                {works.length > 0 && <section className={styles.section} id="home-projects" aria-labelledby="projects-title">
                    <div className={styles.sectionHeader}>
                        <h2 id="projects-title">{locale === 'bg' ? t.work : content.homeProjectsTitle || t.work}</h2>
                        <TextLink href="/projects">{t.allWork}</TextLink>
                    </div>
                    <div className={styles.workSpread}>{works.map(project => <ProjectRow key={project.id} project={project} kind={kindFor(project, projectKinds)} t={t} />)}</div>
                </section>}

                {(photo || poem) && <section className={`${styles.section} ${styles.personalSection}`} id="home-creative" aria-labelledby="home-personal-title">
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
