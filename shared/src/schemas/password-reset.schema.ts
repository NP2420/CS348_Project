import { z } from "zod";

import { emailField, passwordField } from "./auth.schema.js";

export const forgotPasswordBody = z.object({
    email: emailField,
});

export type ForgotPasswordBody = z.infer<typeof forgotPasswordBody>;

export const resetPasswordBody = z.object({
    token: z.string().min(1),
    newPassword: passwordField,
});

export type ResetPasswordBody = z.infer<typeof resetPasswordBody>;
