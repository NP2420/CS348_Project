import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { changePasswordBody } from "shared";
import { z } from "zod";

import { Alert } from "../ui/Alert.js";
import { Button } from "../ui/Button.js";
import { CollapsibleCard } from "../ui/CollapsibleCard.js";
import { TextField } from "../ui/TextField.js";
import { useChangePassword } from "../../hooks/auth/useAuth.js";

const changePasswordFormSchema = changePasswordBody
    .extend({ confirmPassword: z.string().min(1, "Please confirm your password") })
    .refine((data) => data.newPassword === data.confirmPassword, {
        message: "Passwords do not match",
        path: ["confirmPassword"],
    });

type ChangePasswordFormInputs = z.infer<typeof changePasswordFormSchema>;

export function ChangePasswordSection() {
    const changePassword = useChangePassword();

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors },
    } = useForm<ChangePasswordFormInputs>({
        resolver: zodResolver(changePasswordFormSchema),
    });

    const newPasswordError =
        errors.newPassword?.message ?? changePassword.error?.fieldErrors?.newPassword?.[0];

    return (
        <CollapsibleCard
            title="Password"
            summary="Change your password."
            actionLabel="Change password"
        >
            {(close) => {
                function onSubmit(data: ChangePasswordFormInputs) {
                    const { confirmPassword: _confirmPassword, ...rest } = data;

                    changePassword.mutate(rest, {
                        onSuccess: () => {
                            reset();
                        },
                    });
                }

                return (
                    <form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)}>
                        <TextField
                            label="Current password"
                            type="password"
                            autoComplete="current-password"
                            error={errors.currentPassword?.message}
                            {...register("currentPassword")}
                        />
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

                        {changePassword.isError && !newPasswordError && (
                            <Alert variant="error">{changePassword.error.message}</Alert>
                        )}
                        {changePassword.isSuccess && (
                            <Alert variant="success">
                                Password changed. Other devices have been signed out.
                            </Alert>
                        )}

                        <div className="flex gap-2">
                            <Button type="submit" loading={changePassword.isPending}>
                                Change password
                            </Button>
                            <Button type="button" variant="secondary" onClick={close}>
                                Cancel
                            </Button>
                        </div>
                    </form>
                );
            }}
        </CollapsibleCard>
    );
}
