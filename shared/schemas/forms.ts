import { z } from "zod";

const PasswordSchema = z
    .string()
    .min(12, "Password must be at least 12 characters")
    .max(100, "Password is too long")
    .regex(/^\S+$/, "Password cannot contain spaces");

export const UserSchema = z
    .object({
        name: z
            .string()
            .trim()
            .min(3, "Name must be at least 3 characters"),

        email: z
            .email("Invalid email address")
            .trim()
            .toLowerCase(),

        password: PasswordSchema,
    })
    .superRefine((data, ctx) => {
        const password = data.password.toLowerCase();
        const name = data.name.toLowerCase();
        const emailUsername = data.email
            .split("@")[0]
            .toLowerCase();

        if (password.includes(name)) {
            ctx.addIssue({
                code: "custom",
                message: "Password cannot contain your name",
                path: ["password"],
            });
        }

        if (password.includes(emailUsername)) {
            ctx.addIssue({
                code: "custom",
                message: "Password cannot contain parts of your email",
                path: ["password"],
            });
        }
    });