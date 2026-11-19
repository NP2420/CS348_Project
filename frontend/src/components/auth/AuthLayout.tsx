import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import Icon, { type IconName } from "../ui/Icon.js";
import Logo from "../ui/Logo.js";
import "./AuthLayout.css";

type AuthLayoutProps = {
    title: string;
    icon?: IconName;
    children: ReactNode;
    footer?: ReactNode;
};

// Shell for the signed-out pages, as AppLayout is for the signed-in ones.
function AuthLayout({ title, icon, children, footer }: AuthLayoutProps) {
    return (
        <main className="auth-page">
            <title>{`${title} · Planner`}</title>

            <p className="auth-brand">
                <Logo size={26} />
                Planner
            </p>

            <div className="auth-card">
                {icon && (
                    <span className="auth-icon">
                        <Icon name={icon} size={22} />
                    </span>
                )}
                <h1>{title}</h1>
                {children}
            </div>

            {footer && <p className="auth-footer">{footer}</p>}

            <nav className="auth-links" aria-label="Legal">
                <Link to="/terms">Terms of Service</Link>
                <Link to="/privacy">Privacy Policy</Link>
            </nav>
        </main>
    );
}

export default AuthLayout;
