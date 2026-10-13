import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import { AuthLayout } from "../components/auth/AuthLayout.js";
import { Alert } from "../components/ui/Alert.js";
import { Button } from "../components/ui/Button.js";
import { TextField } from "../components/ui/TextField.js";
import { useResendVerification, useVerifyEmail } from "../hooks/auth/useAuth.js";
import { useResendCooldown } from "../hooks/auth/useResendCooldown.js";

function VerifyEmail() {
    const [searchParams] = useSearchParams();
    const token = searchParams.get("token");

    const [resendEmail, setResendEmail] = useState("");

    const verify = useVerifyEmail();
    const resend = useResendVerification();
    const cooldown = useResendCooldown();
    const navigate = useNavigate();

    const hasStartedRef = useRef(false);

    useEffect(() => {
        if (!token || hasStartedRef.current) {
            return;
        }

        hasStartedRef.current = true;
        verify.mutate({ token });
    }, [token, verify]);

    if (!token) {
        return (
            <AuthLayout title="Verify your email">
                <Alert variant="error">This link is missing a verification token.</Alert>
            </AuthLayout>
        );
    }

    if (verify.isSuccess) {
        return (
            <AuthLayout title="Email verified">
                <div className="flex flex-col gap-4">
                    <Alert variant="success">Your email is verified. You can now log in.</Alert>
                    <Button
                        type="button"
                        className="w-full"
                        onClick={() => void navigate("/login")}
                    >
                        Continue to log in
                    </Button>
                </div>
            </AuthLayout>
        );
    }

    if (verify.isError) {
        return (
            <AuthLayout title="Verification failed">
                <div className="flex flex-col gap-4">
                    <Alert variant="error">{verify.error.message}</Alert>

                    {resend.isSuccess ? (
                        <Alert variant="success">
                            If that account needs verifying, a new link is on its way.
                        </Alert>
                    ) : (
                        <>
                            <p className="text-sm text-muted">
                                Enter your email to get a new verification link.
                            </p>
                            <TextField
                                label="Email"
                                type="email"
                                value={resendEmail}
                                onChange={(event) => {
                                    setResendEmail(event.target.value);
                                }}
                            />
                            <Button
                                type="button"
                                variant="secondary"
                                loading={resend.isPending}
                                disabled={resendEmail.length === 0 || cooldown.isActive}
                                onClick={() => {
                                    cooldown.start();
                                    resend.mutate({ email: resendEmail });
                                }}
                            >
                                {cooldown.isActive
                                    ? `Resend available in ${String(cooldown.remaining)}s`
                                    : "Send new link"}
                            </Button>
                        </>
                    )}
                </div>
            </AuthLayout>
        );
    }

    return (
        <AuthLayout title="Verifying your email">
            <p className="text-sm text-muted">Hang on a moment...</p>
        </AuthLayout>
    );
}

export default VerifyEmail;
