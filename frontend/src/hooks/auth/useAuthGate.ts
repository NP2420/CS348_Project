import type { PublicUserDto } from "shared";

import { useCurrentUser } from "./useAuth.js";

export type AuthGateResult =
    | { status: "loading" }
    | { status: "error"; message: string }
    | { status: "authenticated"; user: PublicUserDto }
    | { status: "anonymous" };

// Collapses useCurrentUser's loading/error/data states into the four
// outcomes a route guard actually branches on, so RequireAuth and
// RedirectIfAuthenticated don't each re-derive the same tri-state logic.
export function useAuthGate(): AuthGateResult {
    const { data, error, isLoading } = useCurrentUser();

    if (isLoading) {
        return { status: "loading" };
    }

    if (error) {
        if (error.status === 401) {
            return { status: "anonymous" };
        }

        return { status: "error", message: error.message };
    }

    if (!data) {
        return { status: "anonymous" };
    }

    return { status: "authenticated", user: data.user };
}
