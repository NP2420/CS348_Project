import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";

import { ToastContext, type ShowToast, type ToastOptions } from "../../hooks/ui/useToast.js";
import Icon from "./Icon.js";
import "./Toasts.css";

type Toast = ToastOptions & {
    id: number;
    message: string;
};

const DISMISS_AFTER_MS = 3500;
// Toasts with a button (e.g. Undo) stay longer, so there's time to use it.
const DISMISS_WITH_ACTION_AFTER_MS = 7000;

// Short confirmations ("Task added") in the corner of the screen.
// The container is a live region, so screen readers announce each message.
export function ToastProvider({ children }: { children: ReactNode }) {
    const [toasts, setToasts] = useState<Toast[]>([]);
    const nextId = useRef(0);

    const dismiss = useCallback((id: number) => {
        setToasts((current) => current.filter((toast) => toast.id !== id));
    }, []);

    const show = useCallback<ShowToast>(
        (message, options = {}) => {
            nextId.current += 1;
            const id = nextId.current;
            // Keep at most three on screen.
            setToasts((current) => [...current.slice(-2), { id, message, ...options }]);
            setTimeout(
                () => {
                    dismiss(id);
                },
                options.action ? DISMISS_WITH_ACTION_AFTER_MS : DISMISS_AFTER_MS,
            );
        },
        [dismiss],
    );

    const value = useMemo(() => ({ show }), [show]);

    return (
        <ToastContext value={value}>
            {children}
            <div className="toasts" role="status" aria-live="polite">
                {toasts.map((toast) => (
                    <div key={toast.id} className={`toast toast-${toast.tone ?? "success"}`}>
                        <span>{toast.message}</span>
                        <div className="toast-buttons">
                            {toast.action && (
                                <button
                                    type="button"
                                    className="toast-action"
                                    onClick={() => {
                                        dismiss(toast.id);
                                        toast.action?.onClick();
                                    }}
                                >
                                    {toast.action.label}
                                </button>
                            )}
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
                    </div>
                ))}
            </div>
        </ToastContext>
    );
}
