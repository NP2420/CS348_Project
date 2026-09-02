import {
    useMutation,
    useQuery,
    useQueryClient,
} from "@tanstack/react-query";

import {
    deleteAccount,
    fetchCurrentUser,
    login,
    logout,
    register,
} from "../../api/auth.js";
import { ApiError } from "../../api/client.js";

const AUTH_QUERY_KEY = ["auth", "current-user"] as const;

// Retrieve the currently authenticated user.
export function useCurrentUser() {
    return useQuery<
        Awaited<ReturnType<typeof fetchCurrentUser>>,
        ApiError
    >({
        queryKey: AUTH_QUERY_KEY,
        queryFn: fetchCurrentUser,
        retry: false,
    });
}

// Authenticate a user and update the current-user cache.
export function useLogin() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: login,
        onSuccess: (data) => {
            queryClient.setQueryData(AUTH_QUERY_KEY, data);
        },
    });
}

// Register a new user.
export function useRegister() {
    return useMutation({
        mutationFn: register,
    });
}

// End the current session and clear authenticated user state.
export function useLogout() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: logout,
        onSuccess: () => {
            queryClient.removeQueries({
                queryKey: AUTH_QUERY_KEY,
            });
        },
    });
}

// Delete the account and clear authenticated user state.
export function useDeleteAccount() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: deleteAccount,
        onSuccess: () => {
            queryClient.removeQueries({
                queryKey: AUTH_QUERY_KEY,
            });
        },
    });
}