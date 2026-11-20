import { createContext, useContext } from "react";

export type ToastTone = "success" | "error";

export type ToastOptions = {
    tone?: ToastTone;
    /** A button in the toast, e.g. Undo. Clicking it also dismisses the toast. */
    action?: { label: string; onClick: () => void };
};

export type ShowToast = (message: string, options?: ToastOptions) => void;

export const ToastContext = createContext<{ show: ShowToast } | null>(null);

// Show a toast from any component inside <ToastProvider>.
export function useToast(): ShowToast {
    const context = useContext(ToastContext);

    if (!context) {
        throw new Error("useToast must be used inside <ToastProvider>");
    }

    return context.show;
}
