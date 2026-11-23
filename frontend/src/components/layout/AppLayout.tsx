import { NavLink, Outlet, useNavigate } from "react-router-dom";

import { useCurrentUser, useLogout } from "../../hooks/auth/useAuth.js";
import { TaskDraftsProvider } from "../tasks/TaskDraftsProvider.js";
import Icon from "../ui/Icon.js";
import Logo from "../ui/Logo.js";
import "./AppLayout.css";

// Shell for signed-in pages: header with navigation and sign-out, page below.
function AppLayout() {
    const { data } = useCurrentUser();
    const logout = useLogout();
    const navigate = useNavigate();

    function handleLogout() {
        logout.mutate(undefined, {
            onSuccess: () => {
                void navigate("/login", { replace: true });
            },
        });
    }

    return (
        <>
            <header className="app-header">
                <div className="app-header-inner">
                    <span className="brand">
                        <Logo />
                        Planner
                    </span>

                    <nav className="nav">
                        <NavLink to="/tasks">Tasks</NavLink>
                        <NavLink to="/report">Report</NavLink>
                    </nav>

                    <div className="header-user">
                        <NavLink to="/settings" className="header-account" title="Settings">
                            <Icon name="user" />
                            <span className="header-account-name">
                                {data?.user.name ?? "Settings"}
                            </span>
                        </NavLink>
                        <button type="button" onClick={handleLogout} disabled={logout.isPending}>
                            {logout.isPending ? "Signing out..." : "Sign out"}
                        </button>
                    </div>
                </div>
            </header>

            <main className="app-main">
                {logout.isError && (
                    <p className="form-errors" role="alert">
                        {logout.error.message}
                    </p>
                )}
                {/* Unmounted on sign-out, which throws away any unsaved task edits. */}
                <TaskDraftsProvider>
                    <Outlet />
                </TaskDraftsProvider>
            </main>
        </>
    );
}

export default AppLayout;
