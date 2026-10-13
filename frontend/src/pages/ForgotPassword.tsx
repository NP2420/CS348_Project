import { useState } from "react";
import { Link } from "react-router-dom";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { forgotPasswordBody, type ForgotPasswordBody } from "shared";

import { AuthLayout } from "../components/auth/AuthLayout.js";
import { Alert } from "../components/ui/Alert.js";
import { Button } from "../components/ui/Button.js";
import { TextField } from "../components/ui/TextField.js";
import { useForgotPassword } from "../hooks/auth/useAuth.js";

function ForgotPassword() {
    const [submitted, setSubmitted] = useState(false);
    const forgotPassword = useForgotPassword();

    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<ForgotPasswordBody>({
        resolver: zodResolver(forgotPasswordBody),
    });

    function onSubmit(data: ForgotPasswordBody) {
        forgotPassword.mutate(data, {
            onSuccess: () => {
                setSubmitted(true);
            },
        });
    }

    if (submitted) {
        return (
            <AuthLayout title="Check your email">
                <div className="flex flex-col gap-4">
                    <p className="text-sm text-ink">
                        If an account exists for that address, we sent a link to reset your
                        password.
                    </p>
                    <p className="text-center text-sm text-muted">
                        <Link to="/login" className="text-primary hover:underline">
                            Back to log in
                        </Link>
                    </p>
                </div>
            </AuthLayout>
        );
    }

    return (
        <AuthLayout title="Forgot your password?">
            <form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)}>
                <TextField
                    label="Email"
                    type="email"
                    autoComplete="email"
                    error={errors.email?.message}
                    {...register("email")}
                />

                {forgotPassword.isError && (
                    <Alert variant="error">{forgotPassword.error.message}</Alert>
                )}

                <Button type="submit" loading={forgotPassword.isPending} className="w-full">
                    Send reset link
                </Button>
            </form>

            <p className="mt-6 text-center text-sm text-muted">
                <Link to="/login" className="text-primary hover:underline">
                    Back to log in
                </Link>
            </p>
        </AuthLayout>
    );
}

export default ForgotPassword;
