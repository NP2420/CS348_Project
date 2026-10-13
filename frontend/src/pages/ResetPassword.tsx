import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { resetPasswordBody } from "shared";
import { z } from "zod";

import { AuthLayout } from "../components/auth/AuthLayout.js";
import { Alert } from "../components/ui/Alert.js";
import { Button } from "../components/ui/Button.js";
import { TextField } from "../components/ui/TextField.js";
import { useResetPassword } from "../hooks/auth/useAuth.js";

const resetPasswordFormSchema = resetPasswordBody
    .omit({ token: true })
    .extend({ confirmPassword: z.string().min(1, "Please confirm your password") })
    .refine((data) => data.newPassword === data.confirmPassword, {
        message: "Passwords do not match",
        path: ["confirmPassword"],
    });

type ResetPasswordFormInputs = z.infer<typeof resetPasswordFormSchema>;

function ResetPassword() {
    const [searchParams] = useSearchParams();
    const token = searchParams.get("token");

    const [isDone, setIsDone] = useState(false);
    const resetPassword = useResetPassword();
    const navigate = useNavigate();

    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<ResetPasswordFormInputs>({
        resolver: zodResolver(resetPasswordFormSchema),
    });

    if (!token) {
        return (
            <AuthLayout title="Reset your password">
                <Alert variant="error">This link is missing a reset token.</Alert>
            </AuthLayout>
        );
    }

    function onSubmit(data: ResetPasswordFormInputs) {
        // Unreachable in practice
        if (!token) {
            return;
        }

        const { confirmPassword: _confirmPassword, ...rest } = data;

        resetPassword.mutate(
            { ...rest, token },
            {
                onSuccess: () => {
                    setIsDone(true);
                },
            },
        );
    }

    if (isDone) {
        return (
            <AuthLayout title="Password reset">
                <div className="flex flex-col gap-4">
                    <Alert variant="success">
                        Your password has been reset. You can now log in.
                    </Alert>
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

    const serverPasswordError = resetPassword.error?.fieldErrors?.newPassword?.[0];
    const isExpiredOrInvalid = resetPassword.isError && !serverPasswordError;
    const newPasswordError = errors.newPassword?.message ?? serverPasswordError;

    return (
        <AuthLayout title="Choose a new password">
            <form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)}>
                <TextField
                    label="New password"
                    type="password"
                    autoComplete="new-password"
                    hint="At least 12 characters"
                    error={newPasswordError}
                    {...register("newPassword")}
                />
                <TextField
                    label="Confirm new password"
                    type="password"
                    autoComplete="new-password"
                    error={errors.confirmPassword?.message}
                    {...register("confirmPassword")}
                />

                {resetPassword.isError && !newPasswordError && (
                    <Alert variant="error">{resetPassword.error.message}</Alert>
                )}

                {isExpiredOrInvalid && (
                    <p className="text-center text-sm text-muted">
                        <Link to="/forgot-password" className="text-primary hover:underline">
                            Request a new link
                        </Link>
                    </p>
                )}

                <Button type="submit" loading={resetPassword.isPending} className="w-full">
                    Reset password
                </Button>
            </form>
        </AuthLayout>
    );
}

export default ResetPassword;
