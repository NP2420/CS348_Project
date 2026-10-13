import { Link, useLocation, useNavigate } from "react-router-dom";

import { Button } from "../ui/Button.js";
import { useLogout } from "../../hooks/auth/useAuth.js";

function NavLink({ to, label }: { to: string; label: string }) {
    const location = useLocation();
    const isActive = location.pathname === to;

    return (
        <Link
            to={to}
            className={`text-sm ${isActive ? "font-medium text-ink" : "text-muted hover:text-ink"}`}
        >
            {label}
        </Link>
    );
}

export function AppHeader() {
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
        <header className="border-b border-border">
            <div className="mx-auto flex max-w-2xl items-center justify-between p-4">
                <nav className="flex gap-4">
                    <NavLink to="/" label="Home" />
                    <NavLink to="/profile" label="Profile" />
                </nav>
                <Button variant="secondary" loading={logout.isPending} onClick={handleLogout}>
                    Sign out
                </Button>
            </div>
        </header>
    );
}
