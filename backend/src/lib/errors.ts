export abstract class AppError extends Error {
    abstract readonly status: number;
    abstract readonly code: string;

    /* Whether `message` may be shown to the client. */
    readonly expose: boolean = true;

    /* Whether this error is an expected outcome, not worth a WARN-level log. */
    readonly silent: boolean = false;

    constructor(
        message: string,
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
    override readonly silent = true;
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

/* 403: credentials are correct, but the account's email isn't verified yet. */
export class EmailNotVerifiedError extends AppError {
    readonly status = 403;
    readonly code = "EMAIL_NOT_VERIFIED";
    override readonly silent = true;

    constructor(message = "Please verify your email before logging in.") {
        super(message);
    }
}

/* 403: the CSRF token header is missing or doesn't match the cookie. */
export class CsrfError extends AppError {
    readonly status = 403;
    readonly code = "CSRF_INVALID";

    constructor(message = "Invalid or missing CSRF token") {
        super(message);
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
