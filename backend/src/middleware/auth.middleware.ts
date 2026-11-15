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

    if (typeof token !== "string" || token.length === 0) {
        throw new NoSessionError(); // 401
    }

    const tokenHash = hashSessionToken(token);
    const session = await findValidSession(tokenHash);

    if (!session) {
        throw new NoSessionError(); // 401
    }

    req.userId = session.userId;
    req.sessionTokenHash = tokenHash;

    next();
}

export function authenticated(req: Request): AuthenticatedRequest {
    if (req.userId === undefined || req.sessionTokenHash === undefined) {
        throw new UnauthorizedError(); // 401
    }

    return req as AuthenticatedRequest;
}
