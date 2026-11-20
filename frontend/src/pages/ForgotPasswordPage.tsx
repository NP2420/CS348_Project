import { useState } from "react";
import { Link } from "react-router-dom";
import { emailBody } from "shared";

import AuthLayout from "../components/auth/AuthLayout.js";
import ServerError from "../components/auth/ServerError.js";
import { useForgotPassword } from "../hooks/auth/useAuth.js";

function ForgotPasswordPage() {
    const [email, setEmail] = useState("");
    const [validationError, setValidationError] = useState<string | null>(null);

    const forgot = useForgotPassword();
    const backToLogin = <Link to="/login">Back to log in</Link>;

    // Worded as "if", since the answer is the same whether or not the address has an account.
    if (forgot.isSuccess) {
        return (
            <AuthLayout title="Check your email" icon="mail" footer={backToLogin}>
                <p className="auth-intro">
                    If <strong>{forgot.variables.email}</strong> has a Planner account, we sent it a
                    link to reset the password. The link expires in 30 minutes.
                </p>
                <button
                    type="button"
                    onClick={() => {
                        forgot.reset();
                    }}
                >
                    Try again
                </button>
            </AuthLayout>
        );
    }

    return (
        <AuthLayout title="Reset your password" footer={backToLogin}>
            <p className="auth-intro">Enter your email and we&apos;ll send you a link.</p>
            <form
                onSubmit={(event) => {
                    event.preventDefault();
                    setValidationError(null);

                    const result = emailBody.safeParse({ email });

                    if (!result.success) {
                        setValidationError(result.error.issues[0]?.message ?? "Invalid input");
                        return;
                    }

                    forgot.mutate(result.data);
                }}
            >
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

                {validationError && <p role="alert">{validationError}</p>}
                {forgot.isError && <ServerError error={forgot.error} />}

                <button type="submit" disabled={forgot.isPending}>
                    {forgot.isPending ? "Sending..." : "Email me a reset link"}
                </button>
            </form>
        </AuthLayout>
    );
}

export default ForgotPasswordPage;
