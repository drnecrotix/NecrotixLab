'use client';

import { useState } from 'react';
import { ArrowUpRight, Copy, MessageCircle, Phone } from 'lucide-react';
import { Icons } from '@/components/icons';
import type { ContactMessengers } from '@/lib/contact-messengers';
import styles from './ContactMessengerBanners.module.css';

const copy = {
    bg: {
        label: 'Други начини за контакт', viber: 'Отвори чат във Viber', whatsapp: 'Отвори чат в WhatsApp',
        copy: 'Копирай името', copied: 'Името е копирано', manual: 'Копирай показаното име ръчно.',
        lookup: 'Потърси името в WhatsApp.',
    },
    en: {
        label: 'Other ways to get in touch', viber: 'Open Viber chat', whatsapp: 'Open WhatsApp chat',
        copy: 'Copy username', copied: 'Username copied', manual: 'Copy the displayed username manually.',
        lookup: 'Search for this username in WhatsApp.',
    },
};

export function ContactMessengerBanners({ contact, locale }: { contact: ContactMessengers; locale: string }) {
    const t = locale === 'bg' ? copy.bg : copy.en;
    const [copyStatus, setCopyStatus] = useState('');
    const { viberUrl, whatsappUrl, whatsappUsername } = contact;
    if (!viberUrl && !whatsappUrl && !whatsappUsername) return null;

    const copyUsername = async () => {
        try {
            await navigator.clipboard.writeText(whatsappUsername);
            setCopyStatus(t.copied);
        } catch {
            setCopyStatus(t.manual);
        }
    };

    return <section className={styles.group} aria-label={t.label} data-contact-messengers>
        {viberUrl && <a className={styles.banner} data-platform="viber" href={viberUrl} aria-label={t.viber}>
            <span className={styles.mark} aria-hidden="true"><MessageCircle size={24} /><Phone size={12} /></span>
            <span className={styles.copy}><strong>Viber</strong><span>{t.viber}</span></span>
            <ArrowUpRight size={17} aria-hidden="true" />
        </a>}
        {whatsappUrl ? <a className={styles.banner} data-platform="whatsapp" href={whatsappUrl} aria-label={t.whatsapp}>
            <span className={styles.mark}><Icons.whatsapp width={23} height={23} aria-hidden="true" /></span>
            <span className={styles.copy}><strong>WhatsApp</strong><span>{whatsappUsername || t.whatsapp}</span></span>
            <ArrowUpRight size={17} aria-hidden="true" />
        </a> : whatsappUsername && <div className={styles.banner} data-platform="whatsapp">
            <span className={styles.mark}><Icons.whatsapp width={23} height={23} aria-hidden="true" /></span>
            <div className={styles.copy}><strong>WhatsApp</strong><span>{whatsappUsername}</span></div>
            <button type="button" className={styles.copyButton} aria-label={t.copy} title={t.copy} onClick={copyUsername}><Copy size={17} aria-hidden="true" /></button>
            <p className={styles.hint}>{t.lookup}</p>
            <span className="sr-only" role="status">{copyStatus}</span>
            {copyStatus === t.manual && <p className={styles.hint}>{t.manual}</p>}
            {copyStatus === t.copied && <span className={styles.hint} aria-hidden="true">{t.copied}</span>}
        </div>}
    </section>;
}
