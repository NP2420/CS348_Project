import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { deleteAccountBody, type DeleteAccountBody } from "shared";

import { Alert } from "../ui/Alert.js";
import { Button } from "../ui/Button.js";
import { CollapsibleCard } from "../ui/CollapsibleCard.js";
import { Modal } from "../ui/Modal.js";
import { TextField } from "../ui/TextField.js";
import { useDeleteAccount } from "../../hooks/auth/useAuth.js";

export function DangerZoneSection() {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const deleteAccount = useDeleteAccount();
    const navigate = useNavigate();

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors, isValid },
    } = useForm<DeleteAccountBody>({
        resolver: zodResolver(deleteAccountBody),
        mode: "onChange",
    });

    const nameError = errors.name?.message ?? deleteAccount.error?.fieldErrors?.name?.[0];

    function closeModal() {
        setIsModalOpen(false);
        reset();
        deleteAccount.reset();
    }

    function onSubmit(data: DeleteAccountBody) {
        deleteAccount.mutate(data, {
            onSuccess: () => {
                void navigate("/login", { replace: true });
            },
        });
    }

    return (
        <CollapsibleCard
            title="Danger zone"
            summary="Permanently delete your account."
            actionLabel="Manage"
            className="border-danger/40"
        >
            {(close) => (
                <>
                    <p className="mb-4 text-sm text-muted">
                        Deleting your account is permanent and cannot be undone.
                    </p>

                    <div className="flex gap-2">
                        <Button
                            variant="danger"
                            onClick={() => {
                                setIsModalOpen(true);
                            }}
                        >
                            Delete account
                        </Button>
                        <Button variant="secondary" onClick={close}>
                            Cancel
                        </Button>
                    </div>

                    <Modal open={isModalOpen} onClose={closeModal} title="Delete your account?">
                        <form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)}>
                            <p className="text-sm text-ink">
                                This permanently deletes your account and all associated data. This
                                cannot be undone. Type your full name and current password to
                                confirm.
                            </p>

                            <TextField
                                label="Full name"
                                autoComplete="off"
                                error={nameError}
                                {...register("name")}
                            />
                            <TextField
                                label="Current password"
                                type="password"
                                autoComplete="current-password"
                                error={errors.currentPassword?.message}
                                {...register("currentPassword")}
                            />

                            {deleteAccount.isError && !nameError && (
                                <Alert variant="error">{deleteAccount.error.message}</Alert>
                            )}

                            <div className="mt-2 flex justify-end gap-2">
                                <Button variant="secondary" autoFocus onClick={closeModal}>
                                    Cancel
                                </Button>
                                <Button
                                    type="submit"
                                    variant="danger"
                                    loading={deleteAccount.isPending}
                                    disabled={!isValid}
                                >
                                    Delete account
                                </Button>
                            </div>
                        </form>
                    </Modal>
                </>
            )}
        </CollapsibleCard>
    );
}
