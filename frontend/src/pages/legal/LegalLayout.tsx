import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import Logo from "../../components/ui/Logo.js";
import { LAST_UPDATED } from "./legal-info.js";
import "../../components/auth/AuthLayout.css";
import "./LegalLayout.css";

type LegalLayoutProps = {
    title: string;
    children: ReactNode;
};

function LegalLayout({ title, children }: LegalLayoutProps) {
    return (
        <main className="legal-page">
            <title>{`${title} · Planner`}</title>

            <Link to="/" className="auth-brand legal-brand">
                <Logo size={26} />
                Planner
            </Link>

            <article className="legal">
                <h1>{title}</h1>
                <p className="legal-updated">Last updated {LAST_UPDATED}</p>
                {children}
            </article>

            <nav className="auth-links" aria-label="Legal">
                <Link to="/terms">Terms of Service</Link>
                <Link to="/privacy">Privacy Policy</Link>
            </nav>
        </main>
    );
}

export default LegalLayout;
