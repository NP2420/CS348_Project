import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { loginBody } from "shared";

import AuthLayout from "../components/auth/AuthLayout.js";
import { useLogin } from "../hooks/auth/useAuth.js";

function LoginPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [validationError, setValidationError] = useState<string | null>(null);

    const login = useLogin();
    const navigate = useNavigate();

    return (
        <AuthLayout
            title="Log in"
            footer={
                <>
                    Don&apos;t have an account? <Link to="/register">Sign up</Link>
                </>
            }
        >
            <form
                onSubmit={(event) => {
                    event.preventDefault();
                    setValidationError(null);

                    const result = loginBody.safeParse({
                        email,
                        password,
                    });

                    if (!result.success) {
                        setValidationError(result.error.issues[0]?.message ?? "Invalid input");
                        return;
                    }

                    login.mutate(result.data, {
                        onSuccess: () => {
                            void navigate("/", { replace: true });
                        },
                    });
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

                <div className="auth-field">
                    <label>
                        Password
                        <input
                            type="password"
                            value={password}
                            onChange={(event) => {
                                setPassword(event.target.value);
                            }}
                            autoComplete="current-password"
                            required
                        />
                    </label>
                    <Link to="/forgot-password" className="auth-forgot">
                        Forgot password?
                    </Link>
                </div>

                {validationError && <p role="alert">{validationError}</p>}

                {login.isError && <p role="alert">{login.error.message}</p>}

                <button type="submit" disabled={login.isPending}>
                    {login.isPending ? "Logging in..." : "Log in"}
                </button>
            </form>
        </AuthLayout>
    );
}

export default LoginPage;
