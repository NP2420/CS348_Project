import { z } from "zod";

// Trimmed and lowercased so "Bob@x.com " and "bob@x.com" are one account. 254 is the longest
// address email standards allow.
export const emailField = z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email("Enter a valid email address").max(254));

// The maximum bounds how long hashing a submitted password can take.
export const passwordField = z
    .string()
    .min(12, "Password must be at least 12 characters")
    .max(256, "Password is too long");

// Matches the CHECK on users.display_name.
export const nameField = z.string().trim().min(1, "Name is required").max(100, "Name is too long");

// The date the Terms of Service and Privacy Policy last changed. Bump it whenever either
// changes; the server records it with each acceptance.
export const TERMS_VERSION = "2026-11-18";

// POST /api/auth/register.
export const registerBody = z.object({
    name: nameField,
    email: emailField,
    acceptTerms: z.literal(true, "You must agree to the Terms of Service"),
});

export type RegisterBody = z.infer<typeof registerBody>;

const MIN_SUBSTRING_LENGTH = 4;

// Checked on the server when the password is chosen, since only the server knows the
// account's name and email at that point.
export function passwordPersonalInfoProblems(
    password: string,
    account: { name: string; email: string },
): string[] {
    const lowered = password.toLowerCase();
    const name = account.name.trim().toLowerCase();
    const emailLocalPart = account.email.split("@")[0]?.toLowerCase() ?? "";
    const problems: string[] = [];

    if (name.length >= MIN_SUBSTRING_LENGTH && lowered.includes(name)) {
        problems.push("Password cannot contain your name");
    }

    if (emailLocalPart.length >= MIN_SUBSTRING_LENGTH && lowered.includes(emailLocalPart)) {
        problems.push("Password cannot contain part of your email");
    }

    return problems;
}

// POST /api/auth/login. Only "not empty": an account whose password predates a length rule
// must still be able to sign in.
export const loginBody = z.object({
    email: emailField,
    password: z.string().min(1, "Password is required").max(256),
});

export type LoginBody = z.infer<typeof loginBody>;

// POST /api/auth/resend-signup-link and POST /api/auth/forgot-password.
export const emailBody = z.object({
    email: emailField,
});

export type EmailBody = z.infer<typeof emailBody>;

// Tokens from emailed links are 43 characters; the cap only rejects junk.
const linkToken = z.string().min(1, "This link is incomplete").max(200);

// POST /api/auth/complete-signup.
export const completeSignupBody = z.object({
    token: linkToken,
    password: passwordField,
});

export type CompleteSignupBody = z.infer<typeof completeSignupBody>;

// POST /api/auth/reset-password.
export const resetPasswordBody = z.object({
    token: linkToken,
    password: passwordField,
});

export type ResetPasswordBody = z.infer<typeof resetPasswordBody>;

// PATCH /api/auth/me.
export const updateProfileBody = z.object({
    name: nameField,
});

export type UpdateProfileBody = z.infer<typeof updateProfileBody>;

// The signed-in user; never includes the password hash.
export const publicUser = z.object({
    userId: z.uuid(),
    name: z.string(),
    email: z.string(),
    createdAt: z.iso.datetime(),
});

export type PublicUserDto = z.infer<typeof publicUser>;

// POST /api/auth/login, POST /api/auth/complete-signup and GET /api/auth/me.
export const authResponse = z.object({
    user: publicUser,
});

export type AuthResponse = z.infer<typeof authResponse>;
