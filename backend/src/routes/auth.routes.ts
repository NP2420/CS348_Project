
import { Router } from "express";
import { loginBody, registerBody } from "@forms/shared";
 
import { config } from "../config/index.js";
import { authenticated, requireAuth } from "../middleware/auth.js";
import {
    deleteAccount,
    getCurrentUser,
    loginUser,
    logoutUser,
    registerUser,
} from "../services/auth/auth.service.js";
import {
    loginRateLimiter,
    registerRateLimiter,
} from "../middleware/rate-limit.js";


export const authRouter = Router();

// Build secure session cookie options
function sessionCookieOptions(expiresAt: Date) {
    return {
        httpOnly: true,
        sameSite: "lax" as const,
        secure: config.isProduction,
        path: "/",
        expires: expiresAt,
    };
}

// Options used when removing the session cookie
const clearCookieOptions = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: config.isProduction,
    path: "/",
};

// Registers new user
authRouter.post("/register", registerRateLimiter, async (req, res) => {
    const input = registerBody.parse(req.body);
    const user = await registerUser(input);
 
    res.status(201).json({ user });
});


// Authenticates a user and establish session
authRouter.post("/login", loginRateLimiter, async (req, res) => {
    const input = loginBody.parse(req.body);
    const { user, sessionToken, expiresAt } = await loginUser(input);

    res.cookie(
        config.session.cookieName,
        sessionToken,
        sessionCookieOptions(expiresAt)
    );

    res.status(200).json({ user });
});

// End the current user's session
authRouter.post("/logout", async (req, res) => {
    const cookies = req.cookies as Record<string, string | undefined>;
    const token: unknown = cookies[config.session.cookieName];
    
    if (typeof token === "string" && token.length > 0) {
        await logoutUser(token);
    }

    // Unconditional and idempotent
    res.clearCookie(config.session.cookieName, clearCookieOptions);
    res.status(204).end();
});

// Retrieve the currently authenticated user
authRouter.get("/me", requireAuth, async (req, res) => {
    const { userId } = authenticated(req);
    const user = await getCurrentUser(userId);

    res.status(200).json({ user });
});

// Delete the currently authenticated user's account
authRouter.delete("/me", requireAuth, async (req, res) => {
    const { userId } = authenticated(req);
    await deleteAccount(userId);

    res.clearCookie(config.session.cookieName, clearCookieOptions);
    res.status(204).end();
});