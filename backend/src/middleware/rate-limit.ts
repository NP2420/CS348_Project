import { createHash } from "node:crypto";

import type { NextFunction, Request, Response } from "express";
import rateLimit, { ipKeyGenerator } from "express-rate-limit";

import { config } from "../config/index.js";
import { TooManyRequestsError } from "../lib/errors.js";
import { logger } from "../lib/logger.js";

// Handles rate-limit violations
function rateLimitHandler(req: Request, _res: Response, next: NextFunction): void {
    logger.warn(
        {
            requestId: req.id,
            path: req.originalUrl,
            ip: req.ip,
        },
        "Rate limit exceeded",
    );

    next(new TooManyRequestsError());
}

// Extract and normalize email from request body
function getEmailFromBody(body: unknown): string {
    if (
        typeof body === "object" &&
        body !== null &&
        "email" in body &&
        typeof body.email === "string"
    ) {
        return body.email.trim().toLowerCase();
    }

    return "";
}

// Generate a rate-limit key from client IP + the request body's email
function ipAndEmailKeyGenerator(req: Request): string {
    const email = getEmailFromBody(req.body);
    const ip = ipKeyGenerator(req.ip ?? "unknown");

    return createHash("sha256").update(`${ip}:${email}`).digest("hex");
}

// Limit failed login attempts per IP/email combination
export const loginRateLimiter = rateLimit({
    windowMs: config.rateLimit.login.windowMs,
    limit: config.rateLimit.login.limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    keyGenerator: ipAndEmailKeyGenerator,
    handler: rateLimitHandler,
});

// Limit account registration attempts by client IP
export const registerRateLimiter = rateLimit({
    windowMs: config.rateLimit.register.windowMs,
    limit: config.rateLimit.register.limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    handler: rateLimitHandler,
});

// Apply general request limiit across application
export const globalRateLimiter = rateLimit({
    windowMs: config.rateLimit.global.windowMs,
    limit: config.rateLimit.global.limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    handler: rateLimitHandler,
});

// Limit verification-email resends per IP/email combination. Every response
// is identical regardless of outcome, so unlike
// login this must NOT skip successful requests.
export const resendVerificationRateLimiter = rateLimit({
    windowMs: config.rateLimit.resendVerification.windowMs,
    limit: config.rateLimit.resendVerification.limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    keyGenerator: ipAndEmailKeyGenerator,
    handler: rateLimitHandler,
});

// Limit password/email-change attempts per account. Must be mounted after
// requireAuth, since it keys on req.userId.
export const accountSecurityRateLimiter = rateLimit({
    windowMs: config.rateLimit.accountSecurity.windowMs,
    limit: config.rateLimit.accountSecurity.limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    keyGenerator: (req: Request) => req.userId ?? "unknown",
    handler: rateLimitHandler,
});

// Limit forgot-password requests per IP/email combination. Same
// identical-response-regardless-of-outcome reasoning as resend-verification.
export const forgotPasswordRateLimiter = rateLimit({
    windowMs: config.rateLimit.forgotPassword.windowMs,
    limit: config.rateLimit.forgotPassword.limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    keyGenerator: ipAndEmailKeyGenerator,
    handler: rateLimitHandler,
});
