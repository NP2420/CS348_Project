import type { ReactNode } from "react";

type CardProps = {
    title?: string | undefined;
    description?: string | undefined;
    children: ReactNode;
    className?: string | undefined;
};

export function Card({ title, description, children, className = "" }: CardProps) {
    return (
        <section className={`rounded-xl border border-border bg-paper p-6 ${className}`}>
            {title && (
                <header className="mb-4">
                    <h2 className="font-display text-lg font-semibold text-ink">{title}</h2>
                    {description && <p className="mt-1 text-sm text-muted">{description}</p>}
                </header>
            )}
            {children}
        </section>
    );
}
