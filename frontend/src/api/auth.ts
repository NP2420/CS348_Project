import {
    authResponse,
    type CompleteSignupBody,
    type EmailBody,
    type LoginBody,
    type RegisterBody,
    type ResetPasswordBody,
    type UpdateProfileBody,
} from "shared";
import { z } from "zod";

import { apiFetch } from "./client.js";

const empty = z.undefined();

export async function register(input: RegisterBody) {
    return apiFetch("/auth/register", empty, {
        method: "POST",
        body: input,
    });
}

export async function resendSignupLink(input: EmailBody) {
    return apiFetch("/auth/resend-signup-link", empty, {
        method: "POST",
        body: input,
    });
}

export async function completeSignup(input: CompleteSignupBody) {
    return apiFetch("/auth/complete-signup", authResponse, {
        method: "POST",
        body: input,
    });
}

export async function forgotPassword(input: EmailBody) {
    return apiFetch("/auth/forgot-password", empty, {
        method: "POST",
        body: input,
    });
}

export async function resetPassword(input: ResetPasswordBody) {
    return apiFetch("/auth/reset-password", authResponse, {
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

export async function updateProfile(input: UpdateProfileBody) {
    return apiFetch("/auth/me", authResponse, {
        method: "PATCH",
        body: input,
    });
}

export async function deleteAccount() {
    return apiFetch("/auth/me", empty, {
        method: "DELETE",
    });
}
