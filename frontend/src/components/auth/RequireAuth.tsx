import { Navigate, Outlet } from "react-router-dom";

import { useCurrentUser } from "../../hooks/auth/useAuth.js";
import AuthLayout from "./AuthLayout.js";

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
            <AuthLayout title="Something went wrong" icon="alert">
                <p className="auth-intro">{error.message}</p>
            </AuthLayout>
        );
    }

    if (!data) {
        return <Navigate to="/login" replace />;
    }

    return <Outlet />;
}

export default RequireAuth;
