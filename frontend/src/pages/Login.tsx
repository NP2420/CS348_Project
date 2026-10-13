import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { loginBody, type LoginBody } from "shared";

import { AuthLayout } from "../components/auth/AuthLayout.js";
import { Alert } from "../components/ui/Alert.js";
import { Button } from "../components/ui/Button.js";
import { TextField } from "../components/ui/TextField.js";
import { useLogin, useResendVerification } from "../hooks/auth/useAuth.js";
import { useResendCooldown } from "../hooks/auth/useResendCooldown.js";

function Login() {
    const [attemptedEmail, setAttemptedEmail] = useState<string | null>(null);

    const login = useLogin();
    const resend = useResendVerification();
    const cooldown = useResendCooldown();
    const navigate = useNavigate();

    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<LoginBody>({
        resolver: zodResolver(loginBody),
    });

    function onSubmit(data: LoginBody) {
        setAttemptedEmail(data.email);

        login.mutate(data, {
            onSuccess: () => {
                void navigate("/", { replace: true });
            },
        });
    }

    const isUnverified = login.isError && login.error.code === "EMAIL_NOT_VERIFIED";

    return (
        <AuthLayout title="Log in">
            <form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)}>
                <TextField
                    label="Email"
                    type="email"
                    autoComplete="email"
                    error={errors.email?.message}
                    {...register("email")}
                />

                <TextField
                    label="Password"
                    type="password"
                    autoComplete="current-password"
                    error={errors.password?.message}
                    {...register("password")}
                />

                <p className="-mt-2 text-right text-sm">
                    <Link to="/forgot-password" className="text-primary hover:underline">
                        Forgot password?
                    </Link>
                </p>

                {login.isError && !isUnverified && (
                    <Alert variant="error">{login.error.message}</Alert>
                )}

                {isUnverified && attemptedEmail && (
                    <div className="flex flex-col gap-3">
                        <Alert variant="warning">Please verify your email before logging in.</Alert>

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
                                resend.mutate({ email: attemptedEmail });
                            }}
                        >
                            {cooldown.isActive
                                ? `Resend available in ${String(cooldown.remaining)}s`
                                : "Resend verification email"}
                        </Button>
                    </div>
                )}

                <Button type="submit" loading={login.isPending} className="w-full">
                    Log in
                </Button>
            </form>

            <p className="mt-6 text-center text-sm text-muted">
                Don&apos;t have an account?{" "}
                <Link to="/register" className="text-primary hover:underline">
                    Sign up
                </Link>
            </p>
        </AuthLayout>
    );
}

export default Login;
