import { NavLink, Outlet, useNavigate } from "react-router-dom";

import { useCurrentUser, useLogout } from "../../hooks/auth/useAuth.js";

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
                    <span className="brand">Planner</span>

                    <nav className="nav">
                        <NavLink to="/tasks">Tasks</NavLink>
                        <NavLink to="/report">Report</NavLink>
                    </nav>

                    <div className="header-user">
                        {data && <span className="muted">{data.user.name}</span>}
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
                <Outlet />
            </main>
        </>
    );
}

export default AppLayout;
