import { Navigate, Outlet } from "react-router-dom";

import { useCurrentUser } from "../../hooks/auth/useAuth.js";

function RequireAuth() {
    const { data, error, isLoading } = useCurrentUser();

    if (isLoading) {
        return (
            <p className="page-loading" role="status">
                Loading...
            </p>
        );
    }

    if (error) {
        if (error.status === 401) {
            return <Navigate to="/login" replace />;
        }

        return (
            <main>
                <h1>Something went wrong</h1>
                <p>{error.message}</p>
            </main>
        );
    }

    if (!data) {
        return <Navigate to="/login" replace />;
    }

    return <Outlet />;
}

export default RequireAuth;
