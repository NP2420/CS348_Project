import { Navigate, Outlet } from "react-router-dom";

import { Alert } from "../ui/Alert.js";
import { useAuthGate } from "../../hooks/auth/useAuthGate.js";

function RedirectIfAuthenticated() {
    const gate = useAuthGate();

    switch (gate.status) {
        case "loading":
            return null;
        case "error":
            return (
                <main className="flex min-h-screen items-center justify-center p-8">
                    <Alert variant="error">{gate.message}</Alert>
                </main>
            );
        case "authenticated":
            return <Navigate to="/" replace />;
        case "anonymous":
            return <Outlet />;
    }
}

export default RedirectIfAuthenticated;
