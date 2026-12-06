import { ArrowUpRight, MessageSquareQuote } from 'lucide-react';
import type { GoogleReviewLinks } from '@/lib/google-review-links';
import styles from './GoogleReviews.module.css';

const copy = {
    bg: {
        title: 'Отзиви в Google',
        description: 'Виж какво споделят клиентите за работата с NecrotixLab.',
        read: 'Прочети отзивите',
        write: 'Остави отзив в Google',
        invitation: 'Работили сме заедно? Сподели впечатленията си в Google.',
    },
    en: {
        title: 'Google Reviews',
        description: 'See what clients say about working with NecrotixLab.',
        read: 'Read reviews',
        write: 'Leave a Google review',
        invitation: 'Worked with NecrotixLab? Share your experience on Google.',
    },
};

export function GoogleReviews({ links, locale }: { links: GoogleReviewLinks; locale: string }) {
    if (!links.profileUrl && !links.writeUrl) return null;
    const t = locale === 'bg' ? copy.bg : copy.en;

    return <section className={styles.review} aria-labelledby="home-google-reviews-title" data-google-reviews>
        <span className={styles.seal} aria-hidden="true"><MessageSquareQuote size={22} strokeWidth={1.6} /></span>
        <div className={styles.copy}>
            <h3 id="home-google-reviews-title">{t.title}</h3>
            <p>{links.profileUrl ? t.description : t.invitation}</p>
        </div>
        <div className={styles.links}>
            {links.writeUrl &&
                <a href={links.writeUrl} className={styles.primary}>{t.write}<ArrowUpRight size={15} aria-hidden="true" /></a>}
            {links.profileUrl && links.profileUrl !== links.writeUrl &&
                <a href={links.profileUrl} className={links.writeUrl ? styles.secondary : styles.primary}>{t.read}<ArrowUpRight size={15} aria-hidden="true" /></a>}
        </div>
    </section>;
}
