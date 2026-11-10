import { Navigate, Outlet } from "react-router-dom";

import { useCurrentUser } from "../../hooks/auth/useAuth.js";

function RedirectIfAuthenticated() {
    const { data, error, isLoading } = useCurrentUser();

    if (isLoading) {
        return (
            <p className="page-loading" role="status">
                Loading...
            </p>
        );
    }

    if (error) {
        if (error.status !== 401) {
            return (
                <main>
                    <h1>Something went wrong</h1>
                    <p>{error.message}</p>
                </main>
            );
        }

        return <Outlet />;
    }

    if (data) {
        return <Navigate to="/" replace />;
    }

    return <Outlet />;
}

export default RedirectIfAuthenticated;
