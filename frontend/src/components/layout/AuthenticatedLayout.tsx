import { Outlet } from "react-router-dom";

import { AppHeader } from "./AppHeader.js";

export function AuthenticatedLayout() {
    return (
        <div className="min-h-screen">
            <AppHeader />
            <Outlet />
        </div>
    );
}
