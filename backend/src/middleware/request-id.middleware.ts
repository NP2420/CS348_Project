import { randomUUID } from "node:crypto";
import type { NextFunction, Request, Response } from "express";

// Generated here rather than taken from the client, so a client can't put misleading IDs in the logs.
export function requestId(req: Request, res: Response, next: NextFunction): void {
    req.id = randomUUID();
    res.setHeader("X-Request-Id", req.id);
    next();
}
