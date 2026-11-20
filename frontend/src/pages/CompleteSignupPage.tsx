import { Link, useNavigate, useSearchParams } from "react-router-dom";

import AuthLayout from "../components/auth/AuthLayout.js";
import ChoosePasswordForm from "../components/auth/ChoosePasswordForm.js";
import { useCompleteSignup } from "../hooks/auth/useAuth.js";

function CompleteSignupPage() {
    const [searchParams] = useSearchParams();
    const token = searchParams.get("token") ?? "";

    const complete = useCompleteSignup();
    const navigate = useNavigate();

    if (token === "" || complete.error?.code === "INVALID_LINK") {
        return (
            <AuthLayout title="This link doesn't work" icon="alert">
                <p className="auth-intro">
                    Links expire after 24 hours and work once, and only the newest one you were sent
                    works.
                </p>
                <p className="auth-intro">
                    <Link to="/register">Sign up again</Link> with the same email to get a new link,
                    or <Link to="/login">log in</Link> if you already finished.
                </p>
            </AuthLayout>
        );
    }

    return (
        <AuthLayout title="Choose your password">
            <ChoosePasswordForm
                submitLabel="Create account"
                pendingLabel="Creating account..."
                isPending={complete.isPending}
                error={complete.error}
                onSubmit={(password) => {
                    complete.mutate(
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

export default CompleteSignupPage;
