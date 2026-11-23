import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
    completeSignup,
    deleteAccount,
    fetchCurrentUser,
    forgotPassword,
    login,
    logout,
    register,
    resendSignupLink,
    resetPassword,
    updateProfile,
} from "../../api/auth.js";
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

export function useResendSignupLink() {
    return useMutation<undefined, ApiError, Parameters<typeof resendSignupLink>[0]>({
        mutationFn: resendSignupLink,
    });
}

// Finishing sign-up also signs the user in, so it updates the cache the same way login does.
export function useCompleteSignup() {
    const queryClient = useQueryClient();

    return useMutation<
        Awaited<ReturnType<typeof completeSignup>>,
        ApiError,
        Parameters<typeof completeSignup>[0]
    >({
        mutationFn: completeSignup,
        onSuccess: (data) => {
            queryClient.clear();
            queryClient.setQueryData(AUTH_QUERY_KEY, data);
        },
    });
}

export function useForgotPassword() {
    return useMutation<undefined, ApiError, Parameters<typeof forgotPassword>[0]>({
        mutationFn: forgotPassword,
    });
}

// Resetting signs the user in, possibly in a tab where someone else was signed in, so it
// replaces the cache the same way login does.
export function useResetPassword() {
    const queryClient = useQueryClient();

    return useMutation<
        Awaited<ReturnType<typeof resetPassword>>,
        ApiError,
        Parameters<typeof resetPassword>[0]
    >({
        mutationFn: resetPassword,
        onSuccess: (data) => {
            queryClient.clear();
            queryClient.setQueryData(AUTH_QUERY_KEY, data);
        },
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

export function useUpdateProfile() {
    const queryClient = useQueryClient();

    return useMutation<
        Awaited<ReturnType<typeof updateProfile>>,
        ApiError,
        Parameters<typeof updateProfile>[0]
    >({
        mutationFn: updateProfile,
        onSuccess: (data) => {
            queryClient.setQueryData(AUTH_QUERY_KEY, data);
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
