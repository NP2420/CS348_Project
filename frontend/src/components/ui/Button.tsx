import type { ButtonHTMLAttributes, ReactNode } from "react";

type ButtonVariant = "primary" | "secondary" | "danger" | "ghost";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: ButtonVariant;
    loading?: boolean;
    children: ReactNode;
};

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
    primary: "bg-primary text-paper hover:bg-primary-strong disabled:bg-primary/50",
    secondary:
        "bg-transparent text-ink border border-border hover:bg-ink/5 disabled:text-muted disabled:hover:bg-transparent",
    danger: "bg-danger text-paper hover:bg-danger-strong disabled:bg-danger/50",
    ghost: "bg-transparent text-primary hover:bg-primary/10 disabled:text-muted",
};

export function Button({
    variant = "primary",
    loading = false,
    disabled,
    className = "",
    children,
    ...rest
}: ButtonProps) {
    return (
        <button
            type="button"
            // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
            disabled={disabled || loading}
            className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-paper disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${className}`}
            {...rest}
        >
            {loading && (
                <span
                    aria-hidden="true"
                    className="size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent"
                />
            )}
            {children}
        </button>
    );
}
