import { createContext, useContext } from "react";

export type ToastTone = "success" | "error";

export type ShowToast = (message: string, tone?: ToastTone) => void;

export const ToastContext = createContext<{ show: ShowToast } | null>(null);

// Show a toast from any component inside <ToastProvider>.
export function useToast(): ShowToast {
    const context = useContext(ToastContext);

    if (!context) {
        throw new Error("useToast must be used inside <ToastProvider>");
    }

    return context.show;
}
