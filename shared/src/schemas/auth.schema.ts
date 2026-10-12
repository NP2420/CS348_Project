import { z } from "zod";

// Field primitives used across the account domain (auth, profile, password change).
export const emailField = z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email("Enter a valid email address").max(254));

export const passwordField = z
    .string()
    .min(12, "Password must be at least 12 characters")
    .max(256, "Password is too long");

export const nameField = z
    .string()
    .trim()
    .min(3, "Name must be at least 3 characters")
    .max(100, "Name is too long");

const IANA_TIME_ZONES = new Set(Intl.supportedValuesOf("timeZone"));

export function isValidTimeZone(timeZone: string): boolean {
    return IANA_TIME_ZONES.has(timeZone);
}

// Strict: for explicit profile edits
export const timezoneField = z.string().refine(isValidTimeZone, "Invalid timezone");

export const themeMode = z.enum(["light", "dark", "system"]);

// null means "use the app default" rather than a specific chosen color.
export const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Enter a valid hex color");

export const userTheme = z.object({
    mode: themeMode,
    primary: hexColor.nullable(),
    accent: hexColor.nullable(),
    background: hexColor.nullable(),
});

export type UserTheme = z.infer<typeof userTheme>;

const MIN_SUBSTRING_LENGTH = 3;

export function getPasswordIdentityIssues(
    password: string,
    identity: { name: string; email: string },
): { message: string }[] {
    const issues: { message: string }[] = [];

    const lowerPassword = password.toLowerCase();
    const name = identity.name.toLowerCase();
    const emailLocalPart = identity.email.split("@")[0]?.toLowerCase() ?? "";

    if (name.length >= MIN_SUBSTRING_LENGTH && lowerPassword.includes(name)) {
        issues.push({ message: "Password cannot contain your name" });
    }

    if (emailLocalPart.length >= MIN_SUBSTRING_LENGTH && lowerPassword.includes(emailLocalPart)) {
        issues.push({ message: "Password cannot contain part of your email" });
    }

    return issues;
}

// Registration request.
export const registerBodyBase = z.object({
    name: nameField,
    email: emailField,
    password: passwordField,
    // Loose on purpose: an invalid/omitted zone falls back server-side instead of failing registration
    timezone: z.string().trim().max(100).optional(),
});

export const registerBody = registerBodyBase.superRefine((data, ctx) => {
    for (const issue of getPasswordIdentityIssues(data.password, data)) {
        ctx.addIssue({ code: "custom", message: issue.message, path: ["password"] });
    }
});

export type RegisterBody = z.infer<typeof registerBody>;

export const loginBody = z.object({
    email: emailField,
    password: z.string().min(1, "Password is required").max(256),
});

export type LoginBody = z.infer<typeof loginBody>;

// Public user returned by the authentication API.
export const publicUser = z.object({
    userId: z.uuid(),
    name: z.string(),
    email: z.string(),
    timezone: z.string(),
    theme: userTheme,
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
});

export type PublicUserDto = z.infer<typeof publicUser>;

// Authentication response containing the authenticated user.
export const authResponse = z.object({
    user: publicUser,
});

export type AuthResponse = z.infer<typeof authResponse>;
