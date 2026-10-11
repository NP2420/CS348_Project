import { z } from "zod";

// Standard error response returned by the API.
export const errorResponse = z.object({
    error: z.object({
        code: z.string(),
        message: z.string(),
        details: z.unknown().optional(),
        requestId: z.string().optional(),
    }),
});

export type ErrorResponse = z.infer<typeof errorResponse>;
