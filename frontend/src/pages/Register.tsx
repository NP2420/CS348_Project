import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { registerBody } from "shared";

import { useRegister } from "../hooks/auth/useAuth.js";

function Register() {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [validationError, setValidationError] = useState<string | null>(null);

    const register = useRegister();
    const navigate = useNavigate();

    return (
        <main>
            <h1>Sign up</h1>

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

                    register.mutate(result.data, {
                        onSuccess: () => {
                            void navigate("/login", { replace: true });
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
                        required
                    />
                </label>

                {validationError && <p role="alert">{validationError}</p>}

                {register.isError && <p role="alert">{register.error.message}</p>}

                <button type="submit" disabled={register.isPending}>
                    {register.isPending ? "Signing up..." : "Sign up"}
                </button>
            </form>

            <p>
                Already have an account? <Link to="/login">Log in</Link>
            </p>
        </main>
    );
}

export default Register;
