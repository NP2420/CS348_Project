import { z } from "zod";

export const errorResponse = z.object({
    error: z.object({
        // Stable, for code to branch on (e.g. "VALIDATION_ERROR"). `message` is for people and
        // may change.
        code: z.string(),
        message: z.string(),
        // For VALIDATION_ERROR: { formErrors: string[], fieldErrors: { [field]: string[] } }.
        details: z.unknown().optional(),
        // Same as the X-Request-Id header; finds the request in the server logs.
        requestId: z.string().optional(),
    }),
});

export type ErrorResponse = z.infer<typeof errorResponse>;
