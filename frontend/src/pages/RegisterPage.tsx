import { useState } from "react";
import { Link } from "react-router-dom";
import { registerBody } from "shared";

import AuthLayout from "../components/auth/AuthLayout.js";
import ResendSignupLink from "../components/auth/ResendSignupLink.js";
import ServerError from "../components/auth/ServerError.js";
import { useRegister } from "../hooks/auth/useAuth.js";

// A new tab keeps what's been typed into the form.
function NewTabLink({ to, children }: { to: string; children: string }) {
    return (
        <Link to={to} target="_blank" rel="noreferrer">
            {children}
            <span className="visually-hidden"> (opens in a new tab)</span>
        </Link>
    );
}

function RegisterPage() {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [acceptTerms, setAcceptTerms] = useState(false);
    const [validationError, setValidationError] = useState<string | null>(null);

    const register = useRegister();

    if (register.isSuccess) {
        const sentTo = register.variables.email;

        return (
            <AuthLayout
                title="Check your email"
                icon="mail"
                footer={<Link to="/login">Back to log in</Link>}
            >
                <p className="auth-intro">
                    We sent a link to <strong>{sentTo}</strong>. Open it to choose your password and
                    finish signing up. It expires in 24 hours.
                </p>
                <ResendSignupLink email={sentTo} />
            </AuthLayout>
        );
    }

    return (
        <AuthLayout
            title="Create your account"
            footer={
                <>
                    Already have an account? <Link to="/login">Log in</Link>
                </>
            }
        >
            <form
                onSubmit={(event) => {
                    event.preventDefault();
                    setValidationError(null);

                    const result = registerBody.safeParse({ name, email, acceptTerms });

                    if (!result.success) {
                        setValidationError(result.error.issues[0]?.message ?? "Invalid input");
                        return;
                    }

                    register.mutate(result.data);
                }}
            >
                <label>
                    Name
                    <input
                        type="text"
                        value={name}
                        onChange={(event) => {
                            setName(event.target.value);
                        }}
                        autoComplete="name"
                        required
                    />
                </label>

                <label>
                    Email
                    <input
                        type="email"
                        value={email}
                        onChange={(event) => {
                            setEmail(event.target.value);
                        }}
                        autoComplete="email"
                        required
                    />
                </label>

                <label className="terms-check">
                    <input
                        type="checkbox"
                        checked={acceptTerms}
                        onChange={(event) => {
                            setAcceptTerms(event.target.checked);
                        }}
                        required
                    />
                    <span>
                        I agree to the <NewTabLink to="/terms">Terms of Service</NewTabLink> and
                        have read the <NewTabLink to="/privacy">Privacy Policy</NewTabLink>.
                    </span>
                </label>

                {validationError && <p role="alert">{validationError}</p>}

                {register.isError && <ServerError error={register.error} />}

                <button type="submit" disabled={register.isPending}>
                    {register.isPending ? "Sending..." : "Email me a sign-up link"}
                </button>
            </form>
        </AuthLayout>
    );
}

export default RegisterPage;
