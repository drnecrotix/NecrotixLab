import Image from 'next/image';
import Link from 'next/link';
import { galleryItemHref, type GalleryItemSetting } from '@/lib/gallery-settings';
import type { HomepageContent } from '@/lib/homepage-content';
import type { PublicIdentity } from '@/lib/public-identity';
import styles from '@/components/homepage/EditorialHome.module.css';
import { HeroVisual } from '@/components/sections/HeroVisual';
import type { HomeActivityEntry } from '@/lib/home-activity';
import { HomeAbout } from '@/components/homepage/HomeAbout';
import { StudioHeading, type StudioHeadingTone } from '@/components/homepage/StudioHeading';
import { PracticeMap } from '@/components/homepage/PracticeMap';
import { GoogleReviews } from '@/components/homepage/GoogleReviews';
import { LandingPhotography, type LandingPhoto } from '@/components/homepage/LandingPhotography';

type Props = {
    content: HomepageContent;
    identity: PublicIdentity;
    aboutJourney?: HomeActivityEntry[];
    aboutProjects?: HomeActivityEntry[];
    galleryItems: GalleryItemSetting[];
    locale?: string;
    access?: { blog: boolean; gallery: boolean; wiki: boolean; projects: boolean };
    links?: { photography?: string };
};

const copy = {
    en: { services: 'Services', about: 'Behind NecrotixLab', wiki: 'About me and my work', technology: 'Technical practice', exploreLab: 'Explore the lab' },
    bg: { services: 'Услуги', about: 'Зад NecrotixLab', wiki: 'За мен и работата ми', technology: 'Техническа работа', exploreLab: 'Виж лабораторията' },
} as const;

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

function TextLink({ href, children }: { href: string; children: React.ReactNode }) {
    return <Link className={styles.textLink} href={href}>{children}</Link>;
}

function SectionHeading({ id, title, tone }: { id: string; title: string; tone: StudioHeadingTone }) {
    return <div className={styles.sectionHeader}>
        <div className={styles.sectionTitle}>
            <StudioHeading id={id} title={title} tone={tone} />
        </div>
    </div>;
}

export default function HomeClient({
    content, identity, aboutJourney = [], aboutProjects = [], galleryItems, locale = 'en', access = defaultAccess, links,
}: Props) {
    const t = locale === 'bg' ? copy.bg : copy.en;
    const photos = access.gallery && content.showGallery
        ? galleryItems.filter(item => item.creativeType === 'photography' && item.type === 'image' && item.isVisible && !item.isNsfw && item.slug && imageUrl(item.thumbnailUrl || item.mediaUrl))
        : [];
    const postcards: LandingPhoto[] = photos.map(photo => ({
            title: photo.title, category: photo.photoCategory, href: galleryItemHref(photo.slug), alt: photo.altText || photo.title,
            cover: imageUrl(photo.thumbnailUrl) || imageUrl(photo.mediaUrl),
            src: imageUrl(photo.mediaUrl) || imageUrl(photo.thumbnailUrl),
        }));
    const photographyHref = internalLink(links?.photography, '/gallery?kind=photography');
    const profileImage = imageUrl(identity.avatar || content.profileImage);
    const hasBio = !content.about.enabled && content.showCapabilities && Boolean(content.profileDescription || identity.name);
    const hasPhotography = postcards.length > 0;
    const hasLab = content.showServicesAndLab || content.showEngineering;
    const hasBelowHero = content.about.enabled || hasLab || hasPhotography;
    const directory = [
        content.showServicesAndLab && { href: '/services', label: t.services, kind: 'services' as const },
        content.showServicesAndLab && { href: '/lab', label: t.exploreLab, kind: 'lab' as const },
        content.showEngineering && { href: internalLink(content.engineeringButtonUrl, '/services#engineering'), label: content.engineeringButtonLabel || 'CAD & CNC', kind: 'engineering' as const },
        access.wiki && { href: '/wiki', label: t.wiki, kind: 'wiki' as const },
    ].filter(entry => entry !== false);

    const practice = hasLab && <section className={styles.section} aria-labelledby="home-lab-title">
        <SectionHeading id="home-lab-title" tone="practice" title={t.technology} />
        <PracticeMap entries={directory} locale={locale} />
        <GoogleReviews links={content.googleReviews} locale={locale} />
    </section>;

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
                {content.about.enabled ? <HomeAbout config={content.about} profileImage={profileImage} locale={locale}
                    showWiki={access.wiki} projects={aboutProjects} journey={aboutJourney} socialLinks={[...content.profileSocialLinks,
                        { label: 'GitHub', url: identity.githubUrl }, { label: 'Instagram', url: identity.instagramUrl },
                        { label: 'LinkedIn', url: identity.linkedinUrl }, { label: 'Discord', url: identity.discordUrl },
                    ]} /> : practice}


                {hasPhotography && <section id="home-photography" className={styles.section} aria-labelledby="home-photography-title">
                    <LandingPhotography photos={postcards} locale={locale} archiveHref={photographyHref}
                        verse={locale === 'bg' ? content.photographyVerseBg || content.photographyVerseEn : content.photographyVerseEn || content.photographyVerseBg} />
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
                {content.about.enabled && practice}
            </div>
        </main>
    );
}
