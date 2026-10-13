import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { updateProfileBody, type PublicUserDto, type UpdateProfileBody } from "shared";

import { Alert } from "../ui/Alert.js";
import { Button } from "../ui/Button.js";
import { Card } from "../ui/Card.js";
import { TextField } from "../ui/TextField.js";
import { useUpdateProfile } from "../../hooks/auth/useAuth.js";

const TIME_ZONES = Intl.supportedValuesOf("timeZone");

function formatDate(iso: string): string {
    return new Date(iso).toLocaleDateString(undefined, {
        year: "numeric",
        month: "long",
        day: "numeric",
    });
}

export function ProfileSection({ user }: { user: PublicUserDto }) {
    const [isEditing, setIsEditing] = useState(false);
    const updateProfile = useUpdateProfile();

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors },
    } = useForm<UpdateProfileBody>({
        resolver: zodResolver(updateProfileBody),
        defaultValues: { name: user.name, timezone: user.timezone },
    });

    function onSubmit(data: UpdateProfileBody) {
        updateProfile.mutate(data, {
            onSuccess: () => {
                setIsEditing(false);
            },
        });
    }

    function handleCancel() {
        reset({ name: user.name, timezone: user.timezone });
        setIsEditing(false);
    }

    if (!isEditing) {
        return (
            <Card title="Profile">
                <dl className="flex flex-col gap-3 text-sm">
                    <div className="flex justify-between gap-4">
                        <dt className="text-muted">Name</dt>
                        <dd className="text-ink">{user.name}</dd>
                    </div>
                    <div className="flex justify-between gap-4">
                        <dt className="text-muted">Email</dt>
                        <dd className="text-ink">{user.email}</dd>
                    </div>
                    <div className="flex justify-between gap-4">
                        <dt className="text-muted">Timezone</dt>
                        <dd className="text-ink">{user.timezone}</dd>
                    </div>
                    <div className="flex justify-between gap-4">
                        <dt className="text-muted">Joined</dt>
                        <dd className="text-ink">{formatDate(user.createdAt)}</dd>
                    </div>
                    <div className="flex justify-between gap-4">
                        <dt className="text-muted">Last updated</dt>
                        <dd className="text-ink">{formatDate(user.updatedAt)}</dd>
                    </div>
                </dl>

                <Button
                    variant="secondary"
                    className="mt-4"
                    onClick={() => {
                        setIsEditing(true);
                    }}
                >
                    Edit profile
                </Button>
            </Card>
        );
    }

    return (
        <Card title="Edit profile">
            <form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)}>
                <TextField label="Name" error={errors.name?.message} {...register("name")} />

                <label className="flex flex-col gap-1.5">
                    <span className="text-sm font-medium text-ink">Timezone</span>
                    <select
                        className="rounded-lg border border-border bg-paper px-3 py-2 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        {...register("timezone")}
                    >
                        {TIME_ZONES.map((timeZone) => (
                            <option key={timeZone} value={timeZone}>
                                {timeZone}
                            </option>
                        ))}
                    </select>
                    {errors.timezone && (
                        <p className="text-sm text-danger" role="alert">
                            {errors.timezone.message}
                        </p>
                    )}
                </label>

                {updateProfile.isError && (
                    <Alert variant="error">{updateProfile.error.message}</Alert>
                )}

                <div className="flex gap-2">
                    <Button type="submit" loading={updateProfile.isPending}>
                        Save
                    </Button>
                    <Button type="button" variant="secondary" onClick={handleCancel}>
                        Cancel
                    </Button>
                </div>
            </form>
        </Card>
    );
}
