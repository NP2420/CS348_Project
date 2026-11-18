import { Navigate, Outlet } from "react-router-dom";

import { useCurrentUser } from "../../hooks/auth/useAuth.js";
import AuthLayout from "./AuthLayout.js";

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
                <AuthLayout title="Something went wrong" icon="alert">
                    <p className="auth-intro">{error.message}</p>
                </AuthLayout>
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
