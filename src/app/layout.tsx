import type { Metadata, Viewport } from 'next';
import { Inter, JetBrains_Mono, Playfair_Display, Alex_Brush } from 'next/font/google';
import { getMessages, getLocale } from 'next-intl/server';
import { ThemeProvider, I18nProvider, SmoothScrollProvider } from '@/providers';
import { prisma } from '@/lib/prisma';
import { defaultSeoDefaults, normalizeSeoDefaults } from '@/lib/seo-settings';
import { defaultGeneralSiteSettings, normalizeGeneralSiteSettings } from '@/lib/site-settings';
import { defaultHomepageContent, normalizeHomepageContent, parseCustomMetaTags } from '@/lib/homepage-content';
import { absoluteSocialMediaUrl, getPublicSiteUrl, socialImageDescriptor } from '@/lib/social-metadata';
import { defaultPwaSettings, resolvedPwaIconUrls } from '@/lib/pwa-settings';
import { appleSplashStartupImages } from '@/lib/pwa-icons';
import { browserFavicon } from '@/lib/favicon';
import { getPwaSettings } from '@/lib/pwa-settings.server';
import { NativePwaLayer } from '@/components/pwa/NativePwaLayer';
import { PodcastPlaybackProvider } from '@/components/podcast/PodcastPlaybackProvider';
import { getManagedPageAccessSettings } from '@/lib/page-access';
import { RuntimeErrorReporter } from '@/components/analytics/RuntimeErrorReporter';

import '@/styles/globals.css';
import '@/styles/mobile-polish.css';
import '@/styles/footer-alignment.css';
import '@/styles/blog-mobile.css';
import '@/styles/pwa-native.css';
import '@/styles/pwa-playback.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });
const jetbrainsMono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-jetbrains', display: 'swap' });
const playfair = Playfair_Display({ subsets: ['latin'], variable: '--font-playfair', display: 'swap' });
const signature = Alex_Brush({ weight: '400', subsets: ['latin'], variable: '--font-signature', display: 'swap' });

const siteUrl = getPublicSiteUrl();

export async function generateMetadata(): Promise<Metadata> {
    let seo = defaultSeoDefaults;
    let general = defaultGeneralSiteSettings;
    let homepage = defaultHomepageContent;
    let pwa = defaultPwaSettings;
    let faviconRevision = '';

    try {
        const [settings, pwaSettings] = await Promise.all([
            prisma.siteSettings.findUnique({ where: { id: 'default' } }),
            getPwaSettings().catch(() => defaultPwaSettings),
        ]);
        seo = normalizeSeoDefaults(settings?.seoDefaults);
        general = normalizeGeneralSiteSettings(settings);
        faviconRevision = settings?.updatedAt?.toISOString() ?? '';
        homepage = normalizeHomepageContent(settings?.homepageContent);
        pwa = pwaSettings;
    } catch {
        // Keep the public site renderable when the CMS database is temporarily unavailable.
    }

    const defaultSocialImage = homepage.socialImage;
    const ogImage = absoluteSocialMediaUrl(seo.ogImage || defaultSocialImage);
    const twitterImage = absoluteSocialMediaUrl(seo.twitterImage || seo.ogImage || defaultSocialImage);
    const ogImages = ogImage ? [socialImageDescriptor(ogImage, `${general.siteName} - ${seo.ogTitle}`)!] : undefined;
    const twitterImages = twitterImage ? [socialImageDescriptor(twitterImage, `${general.siteName} - ${seo.twitterTitle}`)!] : undefined;
    const favicon = general.faviconUrl || defaultGeneralSiteSettings.faviconUrl;
    const pack = resolvedPwaIconUrls(pwa);
    const normalizedSiteUrl = siteUrl.replace(/\/$/, '');
    const canonicalUrl = seo.canonicalUrl || normalizedSiteUrl;
    const alternates: Metadata['alternates'] = {
        canonical: canonicalUrl,
        ...(seo.rssEnabled ? { types: { 'application/rss+xml': `${normalizedSiteUrl}/rss.xml` } } : {}),
    };
    const robots = {
        index: seo.indexSite,
        follow: seo.followLinks,
        noarchive: seo.noArchive,
        nosnippet: seo.noSnippet,
        noimageindex: seo.noImageIndex,
        notranslate: seo.noTranslate,
        googleBot: {
            index: seo.indexSite,
            follow: seo.followLinks,
            noarchive: seo.noArchive,
            nosnippet: seo.noSnippet,
            noimageindex: seo.noImageIndex,
            notranslate: seo.noTranslate,
            'max-video-preview': seo.maxVideoPreview,
            'max-image-preview': seo.maxImagePreview,
            'max-snippet': seo.maxSnippet,
        },
    } as Metadata['robots'];

    return {
        title: { default: seo.titleDefault, template: seo.titleTemplate },
        description: seo.description,
        keywords: seo.keywords,
        applicationName: seo.applicationName,
        manifest: '/manifest.webmanifest',
        appleWebApp: {
            capable: true,
            title: pwa.shortName,
            statusBarStyle: pwa.statusBarStyle,
            startupImage: pwa.splashEnabled ? appleSplashStartupImages() : undefined,
        },
        authors: [{ name: seo.authorName }],
        creator: seo.creatorName,
        publisher: seo.publisherName,
        referrer: seo.referrerPolicy,
        metadataBase: new URL(normalizedSiteUrl),
        alternates,
        openGraph: {
            type: 'website',
            locale: seo.locale,
            url: canonicalUrl,
            title: seo.ogTitle,
            description: seo.ogDescription,
            siteName: general.siteName,
            images: ogImages,
        },
        twitter: {
            card: twitterImage ? 'summary_large_image' : 'summary',
            title: seo.twitterTitle,
            description: seo.twitterDescription,
            creator: seo.twitterCreator || undefined,
            images: twitterImages,
        },
        robots,
        verification: seo.googleVerification ? { google: seo.googleVerification } : undefined,
        icons: {
            ...browserFavicon(favicon, faviconRevision, normalizedSiteUrl),
            apple: [{ url: pack.icon180, sizes: '180x180' }],
        },
    };
}

export async function generateViewport(): Promise<Viewport> {
    let pwa = defaultPwaSettings;
    try {
        pwa = await getPwaSettings();
    } catch {
        // Keep the existing light/dark theme-color pair when CMS is unavailable.
    }
    return {
        themeColor: [
            { media: '(prefers-color-scheme: light)', color: pwa.themeColorLight },
            { media: '(prefers-color-scheme: dark)', color: pwa.themeColor },
        ],
        width: 'device-width', initialScale: 1, minimumScale: 1,
        viewportFit: 'cover',
    };
}

import { ThemeAwareClickSpark } from '@/components/ui/ThemeAwareClickSpark';
import { ConditionalNavigation } from '@/components/layout/ConditionalNavigation';
import { ArcPreloaderWrapper } from '@/components/layout/ArcPreloaderWrapper';
import { ChatBot } from '@/components/layout/ChatBot';
import { TrafficAnalyticsTracker } from '@/components/analytics/TrafficAnalyticsTracker';

export default async function RootLayout({ children }: { children: React.ReactNode }) {
    const locale = await getLocale();
    const messages = await getMessages();
    let general = defaultGeneralSiteSettings;
    let homepage = defaultHomepageContent;
    let pwa = defaultPwaSettings;

    try {
        const [settings, pwaSettings] = await Promise.all([
            prisma.siteSettings.findUnique({ where: { id: 'default' } }),
            getPwaSettings(),
        ]);
        general = normalizeGeneralSiteSettings(settings);
        homepage = normalizeHomepageContent(settings?.homepageContent);
        pwa = pwaSettings;
    } catch {
        // Theme and public rendering keep safe defaults when CMS storage is unavailable.
    }

    const customMetaTags = parseCustomMetaTags(homepage.customMetaTags);
    const pageAccess = await getManagedPageAccessSettings();

    return (
        <html
            lang={locale}
            data-scroll-behavior="smooth"
            data-pwa-native={pwa.nativeChrome ? 'on' : 'off'}
            data-pwa-hide-site={pwa.hideSiteChrome ? 'on' : 'off'}
            suppressHydrationWarning
        >
            <head>
                {customMetaTags.map((tag, index) => {
                    const key = `${tag.attribute}-${tag.key}-${index}`;
                    if (tag.attribute === 'property') return <meta key={key} property={tag.key} content={tag.content} />;
                    if (tag.attribute === 'http-equiv') return <meta key={key} httpEquiv={tag.key} content={tag.content} />;
                    return <meta key={key} name={tag.key} content={tag.content} />;
                })}
            </head>
            <body className={`${inter.variable} ${jetbrainsMono.variable} ${playfair.variable} ${signature.variable} font-sans relative`}>
                <ThemeProvider defaultTheme={general.defaultTheme} allowDayMode={general.allowDayMode}>
                    <I18nProvider locale={locale} messages={messages}>
                        <SmoothScrollProvider>
                            <PodcastPlaybackProvider>
                                <ThemeAwareClickSpark>
                                    <ArcPreloaderWrapper showHomepageIntro={homepage.showHero}>
                                        <ConditionalNavigation>{children}</ConditionalNavigation>
                                    </ArcPreloaderWrapper>
                                    <TrafficAnalyticsTracker />
                                    <RuntimeErrorReporter />
                                    <ChatBot headless />
                                    <NativePwaLayer settings={pwa} pageAccess={pageAccess} />
                                </ThemeAwareClickSpark>
                            </PodcastPlaybackProvider>
                        </SmoothScrollProvider>
                    </I18nProvider>
                </ThemeProvider>
            </body>
        </html>
    );
}
