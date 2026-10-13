import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { UserTheme } from "shared";

import {
    changeEmail,
    changePassword,
    deleteAccount,
    fetchCurrentUser,
    forgotPassword,
    login,
    logout,
    register,
    resendVerification,
    resetPassword,
    updateProfile,
    updateTheme,
    verifyEmail,
} from "../../api/auth.js";
import type { ApiError } from "../../api/client.js";
import { applyTheme, clearTheme } from "../../lib/theme.js";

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
        onSuccess: async (data) => {
            await queryClient.cancelQueries({ queryKey: AUTH_QUERY_KEY });
            queryClient.setQueryData(AUTH_QUERY_KEY, data);
            applyTheme(data.user.theme);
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
            clearTheme();
            queryClient.removeQueries({
                queryKey: AUTH_QUERY_KEY,
            });
        },
    });
}

// Delete the account and clear authenticated user state.
export function useDeleteAccount() {
    const queryClient = useQueryClient();

    return useMutation<
        Awaited<ReturnType<typeof deleteAccount>>,
        ApiError,
        Parameters<typeof deleteAccount>[0]
    >({
        mutationFn: deleteAccount,
        onSuccess: () => {
            clearTheme();
            queryClient.removeQueries({
                queryKey: AUTH_QUERY_KEY,
            });
        },
    });
}

// Consume a signup or email-change verification token.
export function useVerifyEmail() {
    return useMutation<
        Awaited<ReturnType<typeof verifyEmail>>,
        ApiError,
        Parameters<typeof verifyEmail>[0]
    >({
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
    return useMutation<
        Awaited<ReturnType<typeof changeEmail>>,
        ApiError,
        Parameters<typeof changeEmail>[0]
    >({
        mutationFn: changeEmail,
    });
}

// Request a password reset link.
export function useForgotPassword() {
    return useMutation<
        Awaited<ReturnType<typeof forgotPassword>>,
        ApiError,
        Parameters<typeof forgotPassword>[0]
    >({
        mutationFn: forgotPassword,
    });
}

// Consume a password reset token and set a new password.
export function useResetPassword() {
    return useMutation<
        Awaited<ReturnType<typeof resetPassword>>,
        ApiError,
        Parameters<typeof resetPassword>[0]
    >({
        mutationFn: resetPassword,
    });
}

const DEFAULT_THEME: UserTheme = { mode: "system", primary: null, accent: null, background: null };

// Update theme mode/colors, applying the change optimistically so picking a
// color feels instant rather than waiting on a round-trip.
export function useUpdateTheme() {
    const queryClient = useQueryClient();

    return useMutation<
        CurrentUserData,
        ApiError,
        Partial<UserTheme>,
        { previous: CurrentUserData | undefined }
    >({
        // Scoped so rapid changes (e.g. mode, then a color swatch) run one at
        // a time instead of racing
        scope: { id: "update-theme" },
        mutationFn: (patch) => {
            const current = queryClient.getQueryData<CurrentUserData>(AUTH_QUERY_KEY);

            return updateTheme({ ...(current?.user.theme ?? DEFAULT_THEME), ...patch });
        },
        onMutate: async (patch) => {
            await queryClient.cancelQueries({ queryKey: AUTH_QUERY_KEY });

            const previous = queryClient.getQueryData<CurrentUserData>(AUTH_QUERY_KEY);

            if (previous) {
                const theme = { ...previous.user.theme, ...patch };
                queryClient.setQueryData(AUTH_QUERY_KEY, { user: { ...previous.user, theme } });
                applyTheme(theme);
            }

            return { previous };
        },
        onError: (_error, _patch, context) => {
            if (context?.previous) {
                queryClient.setQueryData(AUTH_QUERY_KEY, context.previous);
                applyTheme(context.previous.user.theme);
            }
        },
        onSuccess: (data) => {
            queryClient.setQueryData(AUTH_QUERY_KEY, data);
            applyTheme(data.user.theme);
        },
    });
}
