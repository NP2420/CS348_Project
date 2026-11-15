import type { NextFunction, Request, Response } from "express";
import { z, ZodError } from "zod";

import { AppError, NotFoundError } from "../lib/errors.js";
import { logger } from "../lib/logger.js";

type ErrorBody = {
    error: {
        code: string;
        message: string;
        details?: unknown;
        requestId?: string;
    };
};

// Errors raised by express.json() while reading the request body.
type BodyParserError = Error & { type: string; status: number };

function isBodyParserError(error: unknown): error is BodyParserError {
    return (
        error instanceof Error &&
        "type" in error &&
        typeof error.type === "string" &&
        "status" in error &&
        typeof error.status === "number"
    );
}

// 404: Unmatched routes.
export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
    next(new NotFoundError(`No route for ${req.method} ${req.path}`));
}

export function errorHandler(
    error: unknown,
    req: Request,
    res: Response,
    next: NextFunction,
): void {
    // Let Express handle errors if response already started
    if (res.headersSent) {
        next(error);
        return;
    }

    const requestId = req.id;

    // 400: Handle request validation errors
    if (error instanceof ZodError) {
        logger.warn({ err: error, requestId }, "Request validation failed");

        const body: ErrorBody = {
            error: {
                code: "VALIDATION_ERROR",
                message: "Invalid request",
                details: z.flattenError(error),
                ...(requestId !== undefined && { requestId }),
            },
        };

        res.status(400).json(body);
        return;
    }

    // 4xx: Handle client errors raised while parsing the request body.
    if (isBodyParserError(error) && error.status >= 400 && error.status < 500) {
        const tooLarge = error.type === "entity.too.large";
        const invalidJson = error.type === "entity.parse.failed";

        let code = "INVALID_REQUEST_BODY";
        let message = "Request body was rejected";

        if (tooLarge) {
            code = "PAYLOAD_TOO_LARGE";
            message = "Request body is too large";
        } else if (invalidJson) {
            code = "INVALID_JSON";
            message = "Request body is not valid JSON";
        }

        logger.warn({ requestId, type: error.type }, "Rejected request body");

        const body: ErrorBody = {
            error: {
                code,
                message,
                ...(requestId !== undefined && { requestId }),
            },
        };

        res.status(error.status).json(body);
        return;
    }

    // Handle known application errors
    if (error instanceof AppError) {
        const level = error.status >= 500 ? "error" : error.expected ? "debug" : "warn";
        logger[level]({ err: error, requestId }, error.message);

        const body: ErrorBody = {
            error: {
                code: error.code,
                message: error.expose ? error.message : "An internal error occurred",
                details: error.expose ? error.details : undefined,
                ...(requestId !== undefined && { requestId }),
            },
        };

        res.status(error.status).json(body);
        return;
    }

    // 500: Handle unknown errors
    logger.error({ err: error, requestId }, "Unhandled error");

    const body: ErrorBody = {
        error: {
            code: "INTERNAL_ERROR",
            message: "An internal error occurred",
            ...(requestId !== undefined && { requestId }),
        },
    };

    res.status(500).json(body);
}
