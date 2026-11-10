import { useNavigate } from "react-router-dom";

import CategorySelect from "../components/categories/CategorySelect.js";

import { useCurrentUser, useDeleteAccount, useLogout } from "../hooks/auth/useAuth.js";

function Home() {
    const { data } = useCurrentUser();
    const logout = useLogout();
    const deleteAccount = useDeleteAccount();
    const navigate = useNavigate();

    if (!data) {
        return null;
    }

    function handleLogout() {
        logout.mutate(undefined, {
            onSuccess: () => {
                void navigate("/login", { replace: true });
            },
        });
    }

    function handleDeleteAccount() {
        const confirmed = window.confirm(
            "Are you sure you want to delete your account? This action cannot be undone.",
        );

        if (!confirmed) {
            return;
        }

        deleteAccount.mutate(undefined, {
            onSuccess: () => {
                void navigate("/login", { replace: true });
            },
        });
    }

    return (
        <main>
            <h1>Welcome, {data.user.name}</h1>
            <p>{data.user.email}</p>

            {/* Temporary check for Step 3; moves to the Tasks and Report pages next. */}
            <label>
                Category <CategorySelect emptyLabel="All categories" defaultValue="" />
            </label>

            <button
                type="button"
                onClick={handleLogout}
                disabled={logout.isPending || deleteAccount.isPending}
            >
                {logout.isPending ? "Signing out..." : "Sign out"}
            </button>

            <button
                type="button"
                onClick={handleDeleteAccount}
                disabled={logout.isPending || deleteAccount.isPending}
            >
                {deleteAccount.isPending ? "Deleting account..." : "Delete account"}
            </button>

            {logout.isError && <p role="alert">{logout.error.message}</p>}

            {deleteAccount.isError && <p role="alert">{deleteAccount.error.message}</p>}
        </main>
    );
}

export default Home;
