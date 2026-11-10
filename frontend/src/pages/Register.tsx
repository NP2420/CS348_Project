import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { registerBody } from "shared";

import { useLogin, useRegister } from "../hooks/auth/useAuth.js";

function Register() {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [validationError, setValidationError] = useState<string | null>(null);

    const register = useRegister();
    const login = useLogin();
    const navigate = useNavigate();
    const pending = register.isPending || login.isPending;
    const serverError = register.error ?? login.error;
    const serverFieldErrors = serverError?.fieldErrors
        ? Object.values(serverError.fieldErrors).flat()
        : [];

    return (
        <main>
            <p className="auth-brand">Planner</p>
            <h1>Create your account</h1>

            <form
                onSubmit={(event) => {
                    event.preventDefault();
                    setValidationError(null);

                    const result = registerBody.safeParse({
                        name,
                        email,
                        password,
                    });

                    if (!result.success) {
                        setValidationError(result.error.issues[0]?.message ?? "Invalid input");
                        return;
                    }

                    // Sign the new user straight in instead of making them log in again.
                    register.mutate(result.data, {
                        onSuccess: () => {
                            login.mutate(
                                { email: result.data.email, password: result.data.password },
                                {
                                    onSuccess: () => {
                                        void navigate("/", { replace: true });
                                    },
                                },
                            );
                        },
                    });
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

                <label>
                    Password
                    <input
                        type="password"
                        value={password}
                        onChange={(event) => {
                            setPassword(event.target.value);
                        }}
                        autoComplete="new-password"
                        aria-describedby="password-rules"
                        minLength={12}
                        required
                    />
                </label>
                <p id="password-rules" className="field-hint">
                    At least 12 characters, and not containing your name or email.
                </p>

                {validationError && <p role="alert">{validationError}</p>}

                {serverError && (
                    <div role="alert">
                        <p>{serverError.message}</p>
                        {serverFieldErrors.map((message) => (
                            <p key={message}>{message}</p>
                        ))}
                    </div>
                )}

                <button type="submit" disabled={pending}>
                    {pending ? "Creating account..." : "Sign up"}
                </button>
            </form>

            <p>
                Already have an account? <Link to="/login">Log in</Link>
            </p>
        </main>
    );
}

export default Register;
