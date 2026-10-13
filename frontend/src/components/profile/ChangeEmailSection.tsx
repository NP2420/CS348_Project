import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { changeEmailBody, type ChangeEmailBody } from "shared";

import { Alert } from "../ui/Alert.js";
import { Button } from "../ui/Button.js";
import { CollapsibleCard } from "../ui/CollapsibleCard.js";
import { TextField } from "../ui/TextField.js";
import { useChangeEmail } from "../../hooks/auth/useAuth.js";

export function ChangeEmailSection() {
    const changeEmail = useChangeEmail();

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors },
    } = useForm<ChangeEmailBody>({
        resolver: zodResolver(changeEmailBody),
    });

    const newEmailError = errors.newEmail?.message ?? changeEmail.error?.fieldErrors?.newEmail?.[0];

    return (
        <CollapsibleCard
            title="Email"
            summary="Change the email address for your account."
            actionLabel="Change email"
            description="Your current email stays active until you confirm the new one."
        >
            {(close) => {
                function onSubmit(data: ChangeEmailBody) {
                    changeEmail.mutate(data, {
                        onSuccess: () => {
                            reset();
                        },
                    });
                }

                return (
                    <form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)}>
                        <TextField
                            label="New email"
                            type="email"
                            error={newEmailError}
                            {...register("newEmail")}
                        />
                        <TextField
                            label="Current password"
                            type="password"
                            autoComplete="current-password"
                            error={errors.currentPassword?.message}
                            {...register("currentPassword")}
                        />

                        {changeEmail.isError && !newEmailError && (
                            <Alert variant="error">{changeEmail.error.message}</Alert>
                        )}
                        {changeEmail.isSuccess && (
                            <Alert variant="success">
                                Check the new address for a confirmation link.
                            </Alert>
                        )}

                        <div className="flex gap-2">
                            <Button type="submit" loading={changeEmail.isPending}>
                                Send confirmation link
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
