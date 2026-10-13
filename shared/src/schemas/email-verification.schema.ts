import { z } from "zod";

import { emailField } from "./auth.schema.js";

export const verifyEmailBody = z.object({
    token: z.string().min(1),
});

export type VerifyEmailBody = z.infer<typeof verifyEmailBody>;

export const resendVerificationBody = z.object({
    email: emailField,
});

export type ResendVerificationBody = z.infer<typeof resendVerificationBody>;
