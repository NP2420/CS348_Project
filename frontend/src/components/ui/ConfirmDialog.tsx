import { useEffect, useRef } from "react";

type ConfirmDialogProps = {
    open: boolean;
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => void;
    onCancel: () => void;
};

// A confirmation in a native <dialog>: the browser handles focus trapping,
// Escape to cancel, and hiding the rest of the page from screen readers.
function ConfirmDialog({
    open,
    title,
    message,
    confirmLabel,
    onConfirm,
    onCancel,
}: ConfirmDialogProps) {
    const ref = useRef<HTMLDialogElement>(null);
    const cancelRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        const dialog = ref.current;

        if (!dialog) {
            return;
        }

        if (open && !dialog.open) {
            dialog.showModal();
            // Start on the safe choice, so pressing Enter by reflex doesn't delete.
            cancelRef.current?.focus();
        } else if (!open && dialog.open) {
            dialog.close();
        }
    }, [open]);

    return (
        <dialog
            ref={ref}
            className="confirm-dialog"
            aria-labelledby="confirm-dialog-title"
            // Escape key and backdrop close fire "cancel"/"close"; keep React state in sync.
            onClose={onCancel}
            onClick={(event) => {
                // A click on the backdrop lands on the <dialog> element itself.
                if (event.target === event.currentTarget) {
                    onCancel();
                }
            }}
        >
            <h2 id="confirm-dialog-title">{title}</h2>
            <p>{message}</p>
            <div className="form-actions">
                <button type="button" className="button-danger-solid" onClick={onConfirm}>
                    {confirmLabel}
                </button>
                <button type="button" ref={cancelRef} onClick={onCancel}>
                    Cancel
                </button>
            </div>
        </dialog>
    );
}

export default ConfirmDialog;
