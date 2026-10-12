import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
    changeEmail,
    changePassword,
    deleteAccount,
    fetchCurrentUser,
    login,
    logout,
    register,
    resendVerification,
    updateProfile,
    updateTheme,
    verifyEmail,
} from "../../api/auth.js";
import type { ApiError } from "../../api/client.js";

const AUTH_QUERY_KEY = ["auth", "current-user"] as const;

type CurrentUserData = Awaited<ReturnType<typeof fetchCurrentUser>>;

// Retrieve the currently authenticated user.
export function useCurrentUser() {
    return useQuery<CurrentUserData, ApiError>({
        queryKey: AUTH_QUERY_KEY,
        queryFn: fetchCurrentUser,
        retry: false,
    });
}

// Authenticate a user and update the current-user cache.
export function useLogin() {
    const queryClient = useQueryClient();

    return useMutation<CurrentUserData, ApiError, Parameters<typeof login>[0]>({
        mutationFn: login,
        onSuccess: (data) => {
            queryClient.setQueryData(AUTH_QUERY_KEY, data);
        },
    });
}

// Register a new user.
export function useRegister() {
    return useMutation<CurrentUserData, ApiError, Parameters<typeof register>[0]>({
        mutationFn: register,
    });
}

// End the current session and clear authenticated user state.
export function useLogout() {
    const queryClient = useQueryClient();

    return useMutation<Awaited<ReturnType<typeof logout>>, ApiError>({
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

    return useMutation<Awaited<ReturnType<typeof deleteAccount>>, ApiError>({
        mutationFn: deleteAccount,
        onSuccess: () => {
            queryClient.removeQueries({
                queryKey: AUTH_QUERY_KEY,
            });
        },
    });
}

// Consume a signup or email-change verification token.
export function useVerifyEmail() {
    return useMutation<Awaited<ReturnType<typeof verifyEmail>>, ApiError, Parameters<typeof verifyEmail>[0]>({
        mutationFn: verifyEmail,
    });
}

// Re-send a signup verification email.
export function useResendVerification() {
    return useMutation<
        Awaited<ReturnType<typeof resendVerification>>,
        ApiError,
        Parameters<typeof resendVerification>[0]
    >({
        mutationFn: resendVerification,
    });
}

// Update display name and timezone.
export function useUpdateProfile() {
    const queryClient = useQueryClient();

    return useMutation<CurrentUserData, ApiError, Parameters<typeof updateProfile>[0]>({
        mutationFn: updateProfile,
        onSuccess: (data) => {
            queryClient.setQueryData(AUTH_QUERY_KEY, data);
        },
    });
}

// Change password immediately; other sessions are revoked server-side.
export function useChangePassword() {
    return useMutation<
        Awaited<ReturnType<typeof changePassword>>,
        ApiError,
        Parameters<typeof changePassword>[0]
    >({
        mutationFn: changePassword,
    });
}

// Request an email change; takes effect once the new address is confirmed.
export function useChangeEmail() {
    return useMutation<Awaited<ReturnType<typeof changeEmail>>, ApiError, Parameters<typeof changeEmail>[0]>({
        mutationFn: changeEmail,
    });
}

// Update theme mode/colors, applying the change optimistically so picking a
// color feels instant rather than waiting on a round-trip.
export function useUpdateTheme() {
    const queryClient = useQueryClient();

    return useMutation<
        CurrentUserData,
        ApiError,
        Parameters<typeof updateTheme>[0],
        { previous: CurrentUserData | undefined }
    >({
        mutationFn: updateTheme,
        onMutate: async (input) => {
            await queryClient.cancelQueries({ queryKey: AUTH_QUERY_KEY });

            const previous = queryClient.getQueryData<CurrentUserData>(AUTH_QUERY_KEY);

            if (previous) {
                queryClient.setQueryData(AUTH_QUERY_KEY, {
                    user: { ...previous.user, theme: input },
                });
            }

            return { previous };
        },
        onError: (_error, _input, context) => {
            if (context?.previous) {
                queryClient.setQueryData(AUTH_QUERY_KEY, context.previous);
            }
        },
        onSuccess: (data) => {
            queryClient.setQueryData(AUTH_QUERY_KEY, data);
        },
        onSettled: () => {
            void queryClient.invalidateQueries({ queryKey: AUTH_QUERY_KEY });
        },
    });
}
