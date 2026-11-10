import { randomUUID } from "node:crypto";
import type { NextFunction, Request, Response } from "express";

const SAFE_REQUEST_ID = /^[\w.-]{1,128}$/;

// Assign and propagate a unique ID for request tracing
export function requestId(req: Request, res: Response, next: NextFunction): void {
    const inbound = req.get("x-request-id");

    // Reuse a caller's ID only if it's short and plain (letters, digits, - _ .),
    // since it is echoed in a header and written to the logs.
    req.id = inbound !== undefined && SAFE_REQUEST_ID.test(inbound) ? inbound : randomUUID();

    res.setHeader("X-Request-Id", req.id);
    next();
}
