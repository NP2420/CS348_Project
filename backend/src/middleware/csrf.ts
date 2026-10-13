import { randomBytes } from "node:crypto";
import type { NextFunction, Request, Response } from "express";

import { config } from "../config/index.js";
import { CsrfError } from "../lib/errors.js";

export const CSRF_COOKIE_NAME = "csrf";
const CSRF_HEADER_NAME = "x-csrf-token";
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

function generateToken(): string {
    return randomBytes(32).toString("base64url");
}

function csrfCookieOptions() {
    return {
        httpOnly: false,
        sameSite: "lax" as const,
        secure: config.isProduction,
        path: "/",
    };
}

// Forces a fresh token, regardless of whether one already exists
export function issueCsrfToken(res: Response): void {
    res.cookie(CSRF_COOKIE_NAME, generateToken(), csrfCookieOptions());
}

// Double-submit cookie pattern: every response ensures a readable CSRF
// cookie exists; every mutating request must echo that same value back in
// a header.
export function csrfProtection(req: Request, res: Response, next: NextFunction): void {
    const cookies = req.cookies as Record<string, string | undefined>;
    const existingToken = cookies[CSRF_COOKIE_NAME];

    if (!existingToken) {
        issueCsrfToken(res);
    }

    if (SAFE_METHODS.has(req.method)) {
        next();
        return;
    }

    const header = req.get(CSRF_HEADER_NAME);

    if (!header || !existingToken || header !== existingToken) {
        next(new CsrfError());
        return;
    }

    next();
}
