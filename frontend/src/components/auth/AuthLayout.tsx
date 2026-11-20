import type { ReactNode } from "react";

import SignedOutPage from "../layout/SignedOutPage.js";
import Icon, { type IconName } from "../ui/Icon.js";
import "./AuthLayout.css";

type AuthLayoutProps = {
    title: string;
    icon?: IconName;
    children: ReactNode;
    footer?: ReactNode;
};

// The centered card used by sign-in, sign-up and the password pages.
function AuthLayout({ title, icon, children, footer }: AuthLayoutProps) {
    return (
        <SignedOutPage title={title} className="auth-page">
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
        </SignedOutPage>
    );
}

export default AuthLayout;
