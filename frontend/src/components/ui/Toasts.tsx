import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";

import Icon from "./Icon.js";
import { ToastContext, type ShowToast, type ToastTone } from "./toast-context.js";

type Toast = {
    id: number;
    message: string;
    tone: ToastTone;
};

const DISMISS_AFTER_MS = 3500;

// Short confirmations ("Task added") in the corner of the screen.
// The container is a live region, so screen readers announce each message.
export function ToastProvider({ children }: { children: ReactNode }) {
    const [toasts, setToasts] = useState<Toast[]>([]);
    const nextId = useRef(0);

    const dismiss = useCallback((id: number) => {
        setToasts((current) => current.filter((toast) => toast.id !== id));
    }, []);

    const show = useCallback<ShowToast>(
        (message, tone = "success") => {
            nextId.current += 1;
            const id = nextId.current;
            // Keep at most three on screen.
            setToasts((current) => [...current.slice(-2), { id, message, tone }]);
            setTimeout(() => {
                dismiss(id);
            }, DISMISS_AFTER_MS);
        },
        [dismiss],
    );

    const value = useMemo(() => ({ show }), [show]);

    return (
        <ToastContext value={value}>
            {children}
            <div className="toasts" role="status" aria-live="polite">
                {toasts.map((toast) => (
                    <div key={toast.id} className={`toast toast-${toast.tone}`}>
                        <span>{toast.message}</span>
                        <button
                            type="button"
                            className="toast-close"
                            aria-label="Dismiss"
                            onClick={() => {
                                dismiss(toast.id);
                            }}
                        >
                            <Icon name="x" size={14} />
                        </button>
                    </div>
                ))}
            </div>
        </ToastContext>
    );
}
