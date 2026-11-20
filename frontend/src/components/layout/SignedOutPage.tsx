import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import Logo from "../ui/Logo.js";
import "./SignedOutPage.css";

type SignedOutPageProps = {
    title: string;
    className: string;
    linkHome?: boolean;
    children: ReactNode;
};

// The frame around the signed-out and legal pages: background, brand and legal links.
function SignedOutPage({ title, className, linkHome = false, children }: SignedOutPageProps) {
    const brand = (
        <>
            <Logo size={26} />
            Planner
        </>
    );

    return (
        <main className={`signed-out-page ${className}`}>
            <title>{`${title} · Planner`}</title>

            {linkHome ? (
                <Link to="/" className="signed-out-brand">
                    {brand}
                </Link>
            ) : (
                <p className="signed-out-brand">{brand}</p>
            )}

            {children}

            <nav className="signed-out-links" aria-label="Legal">
                <Link to="/terms">Terms of Service</Link>
                <Link to="/privacy">Privacy Policy</Link>
            </nav>
        </main>
    );
}

export default SignedOutPage;
