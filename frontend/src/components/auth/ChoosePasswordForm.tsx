import { useState } from "react";
import { passwordField } from "shared";

import type { ApiError } from "../../api/client.js";
import ServerError from "../ui/ServerError.js";

type ChoosePasswordFormProps = {
    submitLabel: string;
    pendingLabel: string;
    isPending: boolean;
    error: ApiError | null;
    onSubmit: (password: string) => void;
};

// Shared by finishing sign-up and resetting a password.
function ChoosePasswordForm({
    submitLabel,
    pendingLabel,
    isPending,
    error,
    onSubmit,
}: ChoosePasswordFormProps) {
    const [password, setPassword] = useState("");
    const [validationError, setValidationError] = useState<string | null>(null);

    return (
        <form
            onSubmit={(event) => {
                event.preventDefault();
                setValidationError(null);

                const result = passwordField.safeParse(password);

                if (!result.success) {
                    setValidationError(result.error.issues[0]?.message ?? "Invalid input");
                    return;
                }

                onSubmit(result.data);
            }}
        >
            <div className="auth-field">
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
                    At least 12 characters, not containing your name or email, and not one that has
                    appeared in a data breach.
                </p>
            </div>

            {validationError && <p role="alert">{validationError}</p>}
            {error && <ServerError error={error} />}

            <button type="submit" disabled={isPending}>
                {isPending ? pendingLabel : submitLabel}
            </button>
        </form>
    );
}

export default ChoosePasswordForm;
