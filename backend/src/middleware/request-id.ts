import { randomUUID } from "node:crypto";
import type { NextFunction, Request, Response } from "express";
 
// Assign and propagate a unique ID for request tracing
export function requestId(
    req: Request,
    res: Response,
    next: NextFunction
): void {
    const inbound = req.get("x-request-id");
 
    req.id =
        inbound && inbound.length <= 128 ? inbound : randomUUID();
 
    res.setHeader("X-Request-Id", req.id);
    next();
}