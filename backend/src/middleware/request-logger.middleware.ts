import type { NextFunction, Request, Response } from "express";

import { logger } from "../lib/logger.js";

// Log each request when its response finishes or closes prematurely.
// Exclude query strings because they may contain sensitive values.
export function requestLogger(req: Request, res: Response, next: NextFunction): void {
    const start = performance.now();

    res.on("finish", () => {
        logger.info(
            {
                requestId: req.id,
                method: req.method,
                path: req.baseUrl + req.path,
                status: res.statusCode,
                durationMs: Math.round(performance.now() - start),
            },
            "Request completed",
        );
    });

    next();
}
