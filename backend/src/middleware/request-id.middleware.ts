import { randomUUID } from "node:crypto";
import type { NextFunction, Request, Response } from "express";

const SAFE_REQUEST_ID = /^[\w.-]{1,128}$/;

// Assign or propagate a request ID for tracing
export function requestId(req: Request, res: Response, next: NextFunction): void {
    const inbound = req.get("x-request-id");

    req.id = inbound !== undefined && SAFE_REQUEST_ID.test(inbound) ? inbound : randomUUID();

    res.setHeader("X-Request-Id", req.id);
    next();
}
