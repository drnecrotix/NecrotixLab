'use client';

import type { ReactNode, RefObject } from 'react';
import styles from './HomeDialog.module.css';

export function HomeDialog({ dialogRef, id, labelId, onClose, children }: {
    dialogRef: RefObject<HTMLDialogElement | null>;
    id: string;
    labelId: string;
    onClose: () => void;
    children: ReactNode;
}) {
    return <dialog ref={dialogRef} id={id} aria-labelledby={labelId} className={styles.dialog}
        onClose={onClose} onClick={event => {
            if (event.target !== event.currentTarget) return;
            const box = event.currentTarget.getBoundingClientRect();
            if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) {
                event.currentTarget.close();
            }
        }}>
        {children}
    </dialog>;
}
