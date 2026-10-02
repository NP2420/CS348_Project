import type { NextFunction, Request, Response } from "express";

import { config } from "../config/index.js";
import { NoSessionError, UnauthorizedError } from "../lib/errors.js";
import { findValidSession } from "../repositories/sessions.repository.js";
import { hashSessionToken } from "../services/auth/auth.service.js";

export type AuthenticatedRequest = Request & {
    userId: string;
    sessionTokenHash: string;
};

export async function requireAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
    const token: unknown = req.cookies[config.session.cookieName];

    // No session cookie at all: routine for anonymous requests, 401
    if (typeof token !== "string" || token.length === 0) {
        throw new NoSessionError();
    }

    const tokenHash = hashSessionToken(token);
    // Check whether the token corresponds to a valid session
    const session = await findValidSession(tokenHash);

    // Expired/revoked/unrecognized token: routine, not an attack signal, 401
    if (!session) {
        throw new NoSessionError();
    }

    // Attach authenticated user information to the request
    req.userId = session.userId;
    req.sessionTokenHash = tokenHash;

    next();
}

// Post auth access
export function authenticated(req: Request): AuthenticatedRequest {
    // Invalid auth: 401
    if (req.userId === undefined || req.sessionTokenHash === undefined) {
        throw new UnauthorizedError();
    }

    return req as AuthenticatedRequest;
}
