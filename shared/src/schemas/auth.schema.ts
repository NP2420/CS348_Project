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

// POST /api/auth/register.
export const registerBodyBase = z.object({
    name: nameField,
    email: emailField,
    password: passwordField,
});

const MIN_SUBSTRING_LENGTH = 4;

export const registerBody = registerBodyBase.superRefine((data, ctx) => {
    const password = data.password.toLowerCase();
    const name = data.name.toLowerCase();

    const emailLocalPart = data.email.split("@")[0]?.toLowerCase() ?? "";

    if (name.length >= MIN_SUBSTRING_LENGTH && password.includes(name)) {
        ctx.addIssue({
            code: "custom",
            message: "Password cannot contain your name",
            path: ["password"],
        });
    }

    if (emailLocalPart.length >= MIN_SUBSTRING_LENGTH && password.includes(emailLocalPart)) {
        ctx.addIssue({
            code: "custom",
            message: "Password cannot contain part of your email",
            path: ["password"],
        });
    }
});

export type RegisterBody = z.infer<typeof registerBody>;

// POST /api/auth/login. Only "not empty": an account whose password predates a length rule
// must still be able to sign in.
export const loginBody = z.object({
    email: emailField,
    password: z.string().min(1, "Password is required").max(256),
});

export type LoginBody = z.infer<typeof loginBody>;

// The signed-in user; never includes the password hash.
export const publicUser = z.object({
    userId: z.uuid(),
    name: z.string(),
    email: z.string(),
    createdAt: z.iso.datetime(),
});

export type PublicUserDto = z.infer<typeof publicUser>;

// POST /api/auth/login and GET /api/auth/me.
export const authResponse = z.object({
    user: publicUser,
});

export type AuthResponse = z.infer<typeof authResponse>;
