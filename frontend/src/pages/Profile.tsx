import { ChangeEmailSection } from "../components/profile/ChangeEmailSection.js";
import { ChangePasswordSection } from "../components/profile/ChangePasswordSection.js";
import { DangerZoneSection } from "../components/profile/DangerZoneSection.js";
import { ProfileSection } from "../components/profile/ProfileSection.js";
import { ThemeSection } from "../components/theme/ThemeSection.js";
import { useCurrentUser } from "../hooks/auth/useAuth.js";

function Profile() {
    const { data } = useCurrentUser();

    if (!data) {
        return null;
    }

    return (
        <main className="mx-auto max-w-2xl p-6">
            <h1 className="mb-6 font-display text-2xl font-semibold text-ink">Profile</h1>

            <div className="flex flex-col gap-6">
                <ProfileSection user={data.user} />
                <ThemeSection theme={data.user.theme} />
                <ChangeEmailSection />
                <ChangePasswordSection />
                <DangerZoneSection />
            </div>
        </main>
    );
}

export default Profile;
