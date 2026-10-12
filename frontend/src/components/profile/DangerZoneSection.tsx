import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { Alert } from "../ui/Alert.js";
import { Button } from "../ui/Button.js";
import { CollapsibleCard } from "../ui/CollapsibleCard.js";
import { Modal } from "../ui/Modal.js";
import { useDeleteAccount } from "../../hooks/auth/useAuth.js";

export function DangerZoneSection() {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const deleteAccount = useDeleteAccount();
    const navigate = useNavigate();

    function handleConfirmDelete() {
        deleteAccount.mutate(undefined, {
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
            {() => (
                <>
                    <p className="mb-4 text-sm text-muted">
                        Deleting your account is permanent and cannot be undone.
                    </p>
                    <Button
                        variant="danger"
                        onClick={() => {
                            setIsModalOpen(true);
                        }}
                    >
                        Delete account
                    </Button>

                    <Modal
                        open={isModalOpen}
                        onClose={() => {
                            setIsModalOpen(false);
                        }}
                        title="Delete your account?"
                    >
                        <p className="text-sm text-ink">
                            This permanently deletes your account and all associated data. This cannot be
                            undone.
                        </p>

                        {deleteAccount.isError && (
                            <Alert variant="error">{deleteAccount.error.message}</Alert>
                        )}

                        <div className="mt-6 flex justify-end gap-2">
                            <Button
                                variant="secondary"
                                autoFocus
                                onClick={() => {
                                    setIsModalOpen(false);
                                }}
                            >
                                Cancel
                            </Button>
                            <Button
                                variant="danger"
                                loading={deleteAccount.isPending}
                                onClick={handleConfirmDelete}
                            >
                                Delete account
                            </Button>
                        </div>
                    </Modal>
                </>
            )}
        </CollapsibleCard>
    );
}
