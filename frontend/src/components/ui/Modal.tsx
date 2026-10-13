import { useEffect, useRef, type MouseEvent, type ReactNode } from "react";

type ModalProps = {
    open: boolean;
    onClose: () => void;
    title: string;
    children: ReactNode;
};

// Built on the native <dialog> element: showModal() gives us focus trapping,
// Escape-to-close, and backdrop semantics for free.
export function Modal({ open, onClose, title, children }: ModalProps) {
    const dialogRef = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        const dialog = dialogRef.current;

        if (!dialog) {
            return;
        }

        if (open && !dialog.open) {
            dialog.showModal();
        } else if (!open && dialog.open) {
            dialog.close();
        }
    }, [open]);

    function handleBackdropClick(event: MouseEvent<HTMLDialogElement>) {
        if (event.target === dialogRef.current) {
            onClose();
        }
    }

    return (
        <dialog
            ref={dialogRef}
            onClose={onClose}
            onCancel={onClose}
            onClick={handleBackdropClick}
            className="m-auto w-full max-w-md rounded-xl border border-border bg-paper p-6 text-ink backdrop:bg-ink/40"
        >
            <h2 className="font-display text-lg font-semibold">{title}</h2>
            <div className="mt-4">{children}</div>
        </dialog>
    );
}
