import { useState } from "react";
import type { PublicUserDto } from "shared";

import ServerError from "../components/ui/ServerError.js";
import { useCurrentUser, useUpdateProfile } from "../hooks/auth/useAuth.js";
import { useToast } from "../hooks/ui/useToast.js";
import "./SettingsPage.css";

function ProfileSection({ user }: { user: PublicUserDto }) {
    const [name, setName] = useState(user.name);
    const updateProfile = useUpdateProfile();
    const toast = useToast();

    const unchanged = name.trim() === user.name;

    return (
        <section className="card settings-section" aria-labelledby="profile-heading">
            <h2 id="profile-heading">Profile</h2>

            <form
                onSubmit={(event) => {
                    event.preventDefault();
                    updateProfile.mutate(
                        { name },
                        {
                            onSuccess: (data) => {
                                setName(data.user.name);
                                toast("Name saved");
                            },
                        },
                    );
                }}
            >
                <label>
                    Name
                    <input
                        value={name}
                        onChange={(event) => {
                            setName(event.target.value);
                        }}
                        autoComplete="name"
                        maxLength={100}
                        required
                    />
                </label>

                <div className="settings-row">
                    <span className="settings-label">Email</span>
                    <span>{user.email}</span>
                </div>

                {updateProfile.isError && <ServerError error={updateProfile.error} />}

                <div className="form-actions">
                    <button
                        type="submit"
                        className="button-primary"
                        disabled={unchanged || updateProfile.isPending}
                    >
                        {updateProfile.isPending ? "Saving..." : "Save"}
                    </button>
                </div>
            </form>
        </section>
    );
}

function SettingsPage() {
    const { data } = useCurrentUser();

    if (!data) {
        return null;
    }

    return (
        <div className="page settings">
            <h1>Settings</h1>
            <ProfileSection user={data.user} />
        </div>
    );
}

export default SettingsPage;
