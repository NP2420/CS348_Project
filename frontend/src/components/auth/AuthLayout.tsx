import type { ReactNode } from "react";

type AuthLayoutProps = {
    title: string;
    children: ReactNode;
};

export function AuthLayout({ title, children }: AuthLayoutProps) {
    return (
        <main className="flex min-h-screen flex-col items-center justify-center p-6">
            <div className="w-full max-w-sm">
                <h1 className="mb-6 text-center font-display text-2xl font-semibold text-ink">
                    {title}
                </h1>
                <div className="rounded-xl border border-border bg-paper p-6 shadow-sm">
                    {children}
                </div>
            </div>
        </main>
    );
}
