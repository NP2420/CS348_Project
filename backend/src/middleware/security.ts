import type { NextFunction, Request, Response } from "express";

import { config } from "../config/index.js";
import { ForbiddenError } from "../lib/errors.js";

// Response headers for a JSON API. Nothing it returns is meant to be rendered
// as a page, run as a script or shown inside a frame.
export function securityHeaders(_req: Request, res: Response, next: NextFunction): void {
    res.setHeader("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("Cross-Origin-Resource-Policy", "same-origin");

    if (config.isProduction) {
        // Browsers only honour this over HTTPS; tells them to never use plain HTTP.
        res.setHeader("Strict-Transport-Security", "max-age=15552000; includeSubDomains");
    }

    next();
}

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

// Cross-site request forgery (CSRF) defence in depth. The session cookie is
// SameSite=Lax, so browsers already leave it off cross-site POST/PUT/DELETE
// requests; this also rejects any state-changing request that the browser
// itself reports as coming from another site (Sec-Fetch-Site header).
// Requests without the header (older browsers, curl, tests) are allowed and
// still rely on SameSite.
export function rejectCrossSiteWrites(req: Request, _res: Response, next: NextFunction): void {
    if (SAFE_METHODS.has(req.method)) {
        next();
        return;
    }

    const site = req.get("sec-fetch-site");

    if (site !== undefined && site !== "same-origin" && site !== "none") {
        throw new ForbiddenError("Cross-site request blocked");
    }

    next();
}
