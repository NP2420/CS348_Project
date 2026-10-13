import { z } from "zod";

import { emailField, nameField, passwordField, timezoneField, userTheme } from "./auth.schema.js";

// Full replace
export const updateProfileBody = z.object({
    name: nameField,
    timezone: timezoneField,
});

export type UpdateProfileBody = z.infer<typeof updateProfileBody>;

export const changePasswordBody = z.object({
    currentPassword: z.string().min(1, "Current password is required").max(256),
    // Verified server-side
    newPassword: passwordField,
});

export type ChangePasswordBody = z.infer<typeof changePasswordBody>;

// Takes effect only once the new address is verified, the old email stays active until then
export const changeEmailBody = z.object({
    newEmail: emailField,
    currentPassword: z.string().min(1, "Current password is required").max(256),
});

export type ChangeEmailBody = z.infer<typeof changeEmailBody>;

// Same shape as the theme returned on the user; null slots reset to the app default.
export const updateThemeBody = userTheme;

export type UpdateThemeBody = z.infer<typeof updateThemeBody>;

// name must exactly match the account's current name server-side
export const deleteAccountBody = z.object({
    name: z.string().min(1, "Please type your name to confirm"),
    currentPassword: z.string().min(1, "Current password is required").max(256),
});

export type DeleteAccountBody = z.infer<typeof deleteAccountBody>;
