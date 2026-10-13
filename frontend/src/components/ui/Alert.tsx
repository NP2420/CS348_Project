import type { ReactNode } from "react";

type AlertVariant = "info" | "success" | "warning" | "error";

type AlertProps = {
    variant?: AlertVariant;
    children: ReactNode;
};

const VARIANT_CLASSES: Record<AlertVariant, string> = {
    info: "border-primary/30 bg-primary/10 text-primary-strong",
    success: "border-primary/30 bg-primary/10 text-primary-strong",
    warning: "border-accent/40 bg-accent/10 text-accent",
    error: "border-danger/30 bg-danger/10 text-danger",
};

export function Alert({ variant = "info", children }: AlertProps) {
    const role = variant === "error" || variant === "warning" ? "alert" : "status";

    return (
        <div
            role={role}
            className={`rounded-lg border px-4 py-3 text-sm ${VARIANT_CLASSES[variant]}`}
        >
            {children}
        </div>
    );
}
