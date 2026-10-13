import { useState } from "react";
import { Link } from "react-router-dom";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { emailField, getPasswordIdentityIssues, nameField, passwordField } from "shared";
import { z } from "zod";

import { AuthLayout } from "../components/auth/AuthLayout.js";
import { Alert } from "../components/ui/Alert.js";
import { Button } from "../components/ui/Button.js";
import { TextField } from "../components/ui/TextField.js";
import { useRegister, useResendVerification } from "../hooks/auth/useAuth.js";
import { useResendCooldown } from "../hooks/auth/useResendCooldown.js";

const registerFormSchema = z
    .object({
        name: nameField,
        email: emailField,
        password: passwordField,
        confirmPassword: z.string().min(1, "Please confirm your password"),
    })
    .superRefine((data, ctx) => {
        for (const issue of getPasswordIdentityIssues(data.password, data)) {
            ctx.addIssue({ code: "custom", message: issue.message, path: ["password"] });
        }

        if (data.password !== data.confirmPassword) {
            ctx.addIssue({
                code: "custom",
                message: "Passwords do not match",
                path: ["confirmPassword"],
            });
        }
    });

type RegisterFormInputs = z.infer<typeof registerFormSchema>;

function detectTimezone(): string | undefined {
    try {
        return Intl.DateTimeFormat().resolvedOptions().timeZone;
    } catch {
        return undefined;
    }
}

function Register() {
    const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);

    const register = useRegister();
    const resend = useResendVerification();
    const cooldown = useResendCooldown();

    const {
        register: registerField,
        handleSubmit,
        formState: { errors },
    } = useForm<RegisterFormInputs>({
        resolver: zodResolver(registerFormSchema),
    });

    function onSubmit(data: RegisterFormInputs) {
        const { confirmPassword: _confirmPassword, ...rest } = data;

        register.mutate(
            { ...rest, timezone: detectTimezone() },
            {
                onSuccess: () => {
                    setSubmittedEmail(data.email);
                },
            },
        );
    }

    if (submittedEmail) {
        return (
            <AuthLayout title="Check your email">
                <div className="flex flex-col gap-4">
                    <p className="text-sm text-ink">
                        We sent a verification link to <strong>{submittedEmail}</strong>. Click it
                        to activate your account.
                    </p>

                    {resend.isSuccess && (
                        <Alert variant="success">Verification email sent again.</Alert>
                    )}

                    <Button
                        type="button"
                        variant="secondary"
                        loading={resend.isPending}
                        disabled={cooldown.isActive}
                        onClick={() => {
                            cooldown.start();
                            resend.mutate({ email: submittedEmail });
                        }}
                    >
                        {cooldown.isActive
                            ? `Resend available in ${String(cooldown.remaining)}s`
                            : "Resend verification email"}
                    </Button>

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
        <AuthLayout title="Create your account">
            <form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)}>
                <TextField
                    label="Name"
                    autoComplete="name"
                    error={errors.name?.message}
                    {...registerField("name")}
                />

                <TextField
                    label="Email"
                    type="email"
                    autoComplete="email"
                    error={errors.email?.message}
                    {...registerField("email")}
                />

                <TextField
                    label="Password"
                    type="password"
                    autoComplete="new-password"
                    hint="At least 12 characters"
                    error={errors.password?.message}
                    {...registerField("password")}
                />

                <TextField
                    label="Confirm password"
                    type="password"
                    autoComplete="new-password"
                    error={errors.confirmPassword?.message}
                    {...registerField("confirmPassword")}
                />

                {register.isError && <Alert variant="error">{register.error.message}</Alert>}

                <Button type="submit" loading={register.isPending} className="w-full">
                    Sign up
                </Button>
            </form>

            <p className="mt-6 text-center text-sm text-muted">
                Already have an account?{" "}
                <Link to="/login" className="text-primary hover:underline">
                    Log in
                </Link>
            </p>
        </AuthLayout>
    );
}

export default Register;
