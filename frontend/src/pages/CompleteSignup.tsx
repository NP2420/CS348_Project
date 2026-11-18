import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { passwordField } from "shared";

import ServerError from "../components/auth/ServerError.js";
import { useCompleteSignup } from "../hooks/auth/useAuth.js";

function CompleteSignup() {
    const [searchParams] = useSearchParams();
    const token = searchParams.get("token") ?? "";
    const [password, setPassword] = useState("");
    const [validationError, setValidationError] = useState<string | null>(null);

    const complete = useCompleteSignup();
    const navigate = useNavigate();

    if (token === "" || complete.error?.code === "INVALID_LINK") {
        return (
            <main>
                <p className="auth-brand">Planner</p>
                <h1>This link doesn&apos;t work</h1>
                <p>
                    Links expire after 24 hours and work once, and only the newest one you were sent
                    works.
                </p>
                <p>
                    <Link to="/register">Sign up again</Link> with the same email to get a new link,
                    or <Link to="/login">log in</Link> if you already finished.
                </p>
            </main>
        );
    }

    return (
        <main>
            <p className="auth-brand">Planner</p>
            <h1>Choose your password</h1>

            <form
                onSubmit={(event) => {
                    event.preventDefault();
                    setValidationError(null);

                    const result = passwordField.safeParse(password);

                    if (!result.success) {
                        setValidationError(result.error.issues[0]?.message ?? "Invalid input");
                        return;
                    }

                    complete.mutate(
                        { token, password: result.data },
                        {
                            onSuccess: () => {
                                void navigate("/", { replace: true });
                            },
                        },
                    );
                }}
            >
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
                {complete.isError && <ServerError error={complete.error} />}

                <button type="submit" disabled={complete.isPending}>
                    {complete.isPending ? "Creating account..." : "Create account"}
                </button>
            </form>
        </main>
    );
}

export default CompleteSignup;
