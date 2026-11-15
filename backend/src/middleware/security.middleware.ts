import type { NextFunction, Request, Response } from "express";

import { config } from "../config/index.js";
import { ForbiddenError } from "../lib/errors.js";

// Security headers for API responses. These responses are not intended
// to be rendered as HTML, embedded in frames, or loaded as executable resources.
export function securityHeaders(_req: Request, res: Response, next: NextFunction): void {
    // Restrict resource loading and prevent the API from being embedded in frames.
    res.setHeader("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'");
    res.setHeader("X-Frame-Options", "DENY");

    // Prevent MIME-type sniffing and referrer information leakage.
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");

    // Prevent other origins from loading API responses as resources.
    res.setHeader("Cross-Origin-Resource-Policy", "same-origin");

    if (config.isProduction) {
        // Require HTTPS for future requests. Only effective when served over HTTPS.
        res.setHeader("Strict-Transport-Security", "max-age=15552000; includeSubDomains");
    }

    next();
}

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

// Reject state-changing requests that the browser identifies as cross-origin.
// Requests without Fetch Metadata headers are allowed for compatibility with
// non-browser clients; session cookies also use SameSite=Lax.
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
