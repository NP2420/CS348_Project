import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { deleteAccount, fetchCurrentUser, login, logout, register } from "../../api/auth.js";
import type { ApiError } from "../../api/client.js";

const AUTH_QUERY_KEY = ["auth", "current-user"] as const;

// Retrieve the currently authenticated user.
export function useCurrentUser() {
    return useQuery<Awaited<ReturnType<typeof fetchCurrentUser>>, ApiError>({
        queryKey: AUTH_QUERY_KEY,
        queryFn: fetchCurrentUser,
        retry: false,
    });
}

// Authenticate a user and update the current-user cache.
export function useLogin() {
    const queryClient = useQueryClient();

    return useMutation<Awaited<ReturnType<typeof login>>, ApiError, Parameters<typeof login>[0]>({
        mutationFn: login,
        onSuccess: (data) => {
            // Drop anything cached for a previous user before storing the new one.
            queryClient.clear();
            queryClient.setQueryData(AUTH_QUERY_KEY, data);
        },
    });
}

// Register a new user.
export function useRegister() {
    return useMutation<
        Awaited<ReturnType<typeof register>>,
        ApiError,
        Parameters<typeof register>[0]
    >({
        mutationFn: register,
    });
}

// End the current session and clear authenticated user state.
export function useLogout() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: logout,
        onSuccess: () => {
            // Remove every cached query (tasks, reports, categories), not only the
            // user, so the next person to sign in on this tab never sees this data.
            queryClient.clear();
        },
    });
}

// Delete the account and clear authenticated user state.
export function useDeleteAccount() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: deleteAccount,
        onSuccess: () => {
            queryClient.clear();
        },
    });
}
