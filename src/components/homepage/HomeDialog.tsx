'use client';

import { X } from 'lucide-react';
import type { ReactNode, RefObject } from 'react';
import styles from './HomeDialog.module.css';

export function HomeDialog({ dialogRef, id, labelId, onClose, variant, children }: {
    dialogRef: RefObject<HTMLDialogElement | null>;
    id: string;
    labelId: string;
    onClose: () => void;
    variant?: 'postcard';
    children: ReactNode;
}) {
    return <dialog ref={dialogRef} id={id} aria-labelledby={labelId} className={variant === 'postcard' ? styles.dialog + ' ' + styles.postcard : styles.dialog}
        onClose={onClose} onClick={event => {
            if (event.target !== event.currentTarget) return;
            const box = event.currentTarget.getBoundingClientRect();
            if (variant === 'postcard' || event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) {
                event.currentTarget.close();
            }
        }}>
        {children}
    </dialog>;
}

export function HomeDialogClose({ label, onClick, className }: { label: string; onClick: () => void; className?: string }) {
    return <button type="button" className={className ? styles.close + ' ' + className : styles.close} aria-label={label} onClick={onClick}>
        <X size={16} aria-hidden="true" />
    </button>;
}
