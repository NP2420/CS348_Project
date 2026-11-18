export abstract class AppError extends Error {
    abstract readonly status: number;
    abstract readonly code: string;

    /* Whether `message` may be shown to the client. */
    readonly expose: boolean = true;

    /* Whether this error is an expected outcome, not worth a WARN-level log. */
    readonly expected: boolean = false;

    constructor(
        message: string,
        /* Sent to the client when `expose` is true, so it must contain only client-safe data. */
        public readonly details?: unknown,
    ) {
        super(message);
        this.name = new.target.name;

        Object.setPrototypeOf(this, new.target.prototype);
        Error.captureStackTrace(this, new.target);
    }
}

/* 400: the request was malformed or failed validation. */
export class ValidationError extends AppError {
    readonly status = 400;
    readonly code = "VALIDATION_ERROR";

    constructor(message = "Invalid request", details?: unknown) {
        super(message, details);
    }
}

/* 401: the caller is not authenticated, or credentials were wrong. */
export class UnauthorizedError extends AppError {
    readonly status = 401;
    readonly code = "UNAUTHORIZED";

    constructor(message = "Unauthorized", details?: unknown) {
        super(message, details);
    }
}

/*
 * 401: the caller has no active session (no cookie, or an expired/revoked
 * one). Routine for anonymous or logged-out requests, not worth a WARN.
 */
export class NoSessionError extends UnauthorizedError {
    override readonly expected = true;
}

/*
 * 403: the caller is authenticated but not permitted.
 */
export class ForbiddenError extends AppError {
    readonly status = 403;
    readonly code = "FORBIDDEN";

    constructor(message = "Forbidden", details?: unknown) {
        super(message, details);
    }
}

/* 400: an emailed link's token is unknown, already used, or expired. */
export class InvalidLinkError extends AppError {
    readonly status = 400;
    readonly code = "INVALID_LINK";
    override readonly expected = true;

    constructor(message = "This link is invalid or has expired", details?: unknown) {
        super(message, details);
    }
}

/* 404: no such resource, or none visible to this caller. */
export class NotFoundError extends AppError {
    readonly status = 404;
    readonly code = "NOT_FOUND";

    constructor(message = "Resource not found", details?: unknown) {
        super(message, details);
    }
}

/* 409: the request conflicts with current state (usually a uniqueness rule). */
export class ConflictError extends AppError {
    readonly status = 409;
    readonly code = "CONFLICT";

    constructor(message = "Resource conflict", details?: unknown) {
        super(message, details);
    }
}

/* 429: rate limit exceeded for requests. */
export class TooManyRequestsError extends AppError {
    readonly status = 429;
    readonly code = "RATE_LIMIT_EXCEEDED";

    constructor(message = "Too many requests. Please try again later.", details?: unknown) {
        super(message, details);
    }
}

/* 500: an unexpected failure. Its message is never sent to the client. */
export class InternalError extends AppError {
    readonly status = 500;
    readonly code = "INTERNAL_ERROR";
    override readonly expose = false;

    constructor(message = "An internal error occurred", details?: unknown) {
        super(message, details);
    }
}
