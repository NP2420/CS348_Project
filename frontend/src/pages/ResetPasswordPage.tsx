import { Link, useNavigate, useSearchParams } from "react-router-dom";

import AuthLayout from "../components/auth/AuthLayout.js";
import ChoosePasswordForm from "../components/auth/ChoosePasswordForm.js";
import { useResetPassword } from "../hooks/auth/useAuth.js";

function ResetPasswordPage() {
    const [searchParams] = useSearchParams();
    const token = searchParams.get("token") ?? "";

    const reset = useResetPassword();
    const navigate = useNavigate();

    if (token === "" || reset.error?.code === "INVALID_LINK") {
        return (
            <AuthLayout title="This link doesn't work" icon="alert">
                <p className="auth-intro">
                    Reset links expire after 30 minutes and work once, and only the newest one you
                    were sent works.
                </p>
                <p className="auth-intro">
                    <Link to="/forgot-password">Ask for a new link</Link>.
                </p>
            </AuthLayout>
        );
    }

    return (
        <AuthLayout title="Choose a new password">
            <p className="auth-intro">This signs you out on every other device.</p>
            <ChoosePasswordForm
                submitLabel="Change password"
                pendingLabel="Changing password..."
                isPending={reset.isPending}
                error={reset.error}
                onSubmit={(password) => {
                    reset.mutate(
                        { token, password },
                        {
                            onSuccess: () => {
                                void navigate("/", { replace: true });
                            },
                        },
                    );
                }}
            />
        </AuthLayout>
    );
}

export default ResetPasswordPage;
