import { Router } from "express";
import { loginBody, registerBody } from "shared";

import { config } from "../../config/index.js";
import { authenticated, readSessionToken, requireAuth } from "./auth.middleware.js";
import {
    deleteAccount,
    getCurrentUser,
    loginUser,
    logoutUser,
    registerUser,
} from "./auth.service.js";
import { loginRateLimiter, registerRateLimiter } from "../../middleware/rate-limit.middleware.js";

export const authRouter = Router();

function sessionCookieOptions(expiresAt: Date) {
    return {
        httpOnly: true,
        sameSite: "lax" as const,
        secure: config.isProduction,
        path: "/",
        expires: expiresAt,
    };
}

const clearCookieOptions = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: config.isProduction,
    path: "/",
};

authRouter.post("/register", registerRateLimiter, async (req, res) => {
    const input = registerBody.parse(req.body);
    const user = await registerUser(input);

    res.status(201).json({ user });
});

authRouter.post("/login", loginRateLimiter, async (req, res) => {
    const input = loginBody.parse(req.body);
    const { user, sessionToken, expiresAt } = await loginUser(input);

    res.cookie(config.session.cookieName, sessionToken, sessionCookieOptions(expiresAt));

    res.status(200).json({ user });
});

authRouter.post("/logout", async (req, res) => {
    const token = readSessionToken(req);

    if (token) {
        await logoutUser(token);
    }

    // Clear the cookie even when no valid session exists.
    res.clearCookie(config.session.cookieName, clearCookieOptions);
    res.status(204).end();
});

authRouter.get("/me", requireAuth, async (req, res) => {
    const { userId } = authenticated(req);
    const user = await getCurrentUser(userId);

    res.status(200).json({ user });
});

authRouter.delete("/me", requireAuth, async (req, res) => {
    const { userId } = authenticated(req);
    await deleteAccount(userId);

    res.clearCookie(config.session.cookieName, clearCookieOptions);
    res.status(204).end();
});
