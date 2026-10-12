import {
    authResponse,
    type ChangeEmailBody,
    type ChangePasswordBody,
    type LoginBody,
    type RegisterBody,
    type ResendVerificationBody,
    type UpdateProfileBody,
    type UpdateThemeBody,
    type VerifyEmailBody,
} from "shared";
import { z } from "zod";

import { apiFetch } from "./client.js";

const empty = z.undefined();

export async function register(input: RegisterBody) {
    return apiFetch("/auth/register", authResponse, {
        method: "POST",
        body: input,
    });
}

export async function login(input: LoginBody) {
    return apiFetch("/auth/login", authResponse, {
        method: "POST",
        body: input,
    });
}

export async function logout() {
    return apiFetch("/auth/logout", empty, {
        method: "POST",
    });
}

export async function fetchCurrentUser() {
    return apiFetch("/auth/me", authResponse);
}

export async function deleteAccount() {
    return apiFetch("/auth/me", empty, {
        method: "DELETE",
    });
}

export async function verifyEmail(input: VerifyEmailBody) {
    return apiFetch("/auth/verify-email", empty, {
        method: "POST",
        body: input,
    });
}

export async function resendVerification(input: ResendVerificationBody) {
    return apiFetch("/auth/resend-verification", empty, {
        method: "POST",
        body: input,
    });
}

export async function updateProfile(input: UpdateProfileBody) {
    return apiFetch("/auth/me/profile", authResponse, {
        method: "PATCH",
        body: input,
    });
}

export async function changePassword(input: ChangePasswordBody) {
    return apiFetch("/auth/me/password", empty, {
        method: "PATCH",
        body: input,
    });
}

export async function changeEmail(input: ChangeEmailBody) {
    return apiFetch("/auth/me/email", empty, {
        method: "PATCH",
        body: input,
    });
}

export async function updateTheme(input: UpdateThemeBody) {
    return apiFetch("/auth/me/theme", authResponse, {
        method: "PATCH",
        body: input,
    });
}
