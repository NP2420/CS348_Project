import { useState } from "react";
import { Link } from "react-router-dom";
import { registerBody } from "shared";

import ResendSignupLink from "../components/auth/ResendSignupLink.js";
import ServerError from "../components/auth/ServerError.js";
import { useRegister } from "../hooks/auth/useAuth.js";

function Register() {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [validationError, setValidationError] = useState<string | null>(null);

    const register = useRegister();

    if (register.isSuccess) {
        const sentTo = register.variables.email;

        return (
            <main>
                <p className="auth-brand">Planner</p>
                <h1>Check your email</h1>
                <p>
                    We sent an email to <strong>{sentTo}</strong>. Open the link in it to choose
                    your password and finish signing up. The link expires in 24 hours.
                </p>
                <ResendSignupLink email={sentTo} />
                <p>
                    <Link to="/login">Back to log in</Link>
                </p>
            </main>
        );
    }

    return (
        <main>
            <p className="auth-brand">Planner</p>
            <h1>Create your account</h1>

            <form
                onSubmit={(event) => {
                    event.preventDefault();
                    setValidationError(null);

                    const result = registerBody.safeParse({ name, email });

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
                        aria-describedby="email-next-step"
                        required
                    />
                </label>
                <p id="email-next-step" className="field-hint">
                    We&apos;ll email you a link to choose your password.
                </p>

                {validationError && <p role="alert">{validationError}</p>}

                {register.isError && <ServerError error={register.error} />}

                <button type="submit" disabled={register.isPending}>
                    {register.isPending ? "Sending..." : "Continue"}
                </button>
            </form>

            <p>
                Already have an account? <Link to="/login">Log in</Link>
            </p>
        </main>
    );
}

export default Register;
