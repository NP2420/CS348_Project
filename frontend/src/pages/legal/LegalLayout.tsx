import type { ReactNode } from "react";

import SignedOutPage from "../../components/layout/SignedOutPage.js";
import { LAST_UPDATED } from "./legal-info.js";
import "./LegalLayout.css";

type LegalLayoutProps = {
    title: string;
    children: ReactNode;
};

function LegalLayout({ title, children }: LegalLayoutProps) {
    return (
        <SignedOutPage title={title} className="legal-page" linkHome>
            <article className="legal">
                <h1>{title}</h1>
                <p className="legal-updated">Last updated {LAST_UPDATED}</p>
                {children}
            </article>
        </SignedOutPage>
    );
}

export default LegalLayout;
