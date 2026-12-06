'use client';

import { JournalPostcard, type JournalPhoto } from './JournalPostcard';
import rail from './JournalShelf.module.css';
import styles from './EditorialHome.module.css';
import { shelfCopies, useShelfLoop } from './useShelfLoop';

export function PhotographyShelf({ photos, locale, label }: { photos: JournalPhoto[]; locale: string; label: string }) {
    const loop = useShelfLoop(photos.length);

    return <div id="home-photography" tabIndex={-1} className={styles.postcardGroup}>
        <div className={rail.shelf}>
            <div ref={loop.ref} data-photo-track className={rail.bookTrack + ' ' + styles.photoTrack}
                role="group" aria-label={label} tabIndex={photos.length > 1 ? 0 : undefined} onKeyDown={loop.onKeyDown}>
                {shelfCopies(photos).map(({ item: photo, index, band }) =>
                    <JournalPostcard key={photo.href + ':' + band} photo={photo} locale={locale} index={index}
                        onPreviewSelect={band !== 0 ? () => loop.openOriginal(index) : undefined} />)}
            </div>
        </div>
    </div>;
}
