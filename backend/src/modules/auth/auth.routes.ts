import { Router } from "express";
import {
    completeSignupBody,
    emailBody,
    loginBody,
    registerBody,
    resetPasswordBody,
    updateProfileBody,
} from "shared";

import { config } from "../../config/index.js";
import { authenticated, readSessionToken, requireAuth } from "./auth.middleware.js";
import {
    completeSignup,
    deleteAccount,
    getCurrentUser,
    loginUser,
    logoutUser,
    registerUser,
    requestPasswordReset,
    resendSignupLink,
    resetPassword,
    updateProfile,
} from "./auth.service.js";
import {
    loginRateLimiter,
    registerRateLimiter,
    resetEmailRateLimiter,
    signupEmailRateLimiter,
} from "../../middleware/rate-limit.middleware.js";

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

// The responses below don't say whether the email is registered; the emails do.
authRouter.post("/register", registerRateLimiter, signupEmailRateLimiter, async (req, res) => {
    const input = registerBody.parse(req.body);
    await registerUser(input);

    res.status(204).end();
});

authRouter.post("/resend-signup-link", signupEmailRateLimiter, async (req, res) => {
    const { email } = emailBody.parse(req.body);
    await resendSignupLink(email);

    res.status(204).end();
});

authRouter.post("/complete-signup", async (req, res) => {
    const { token, password } = completeSignupBody.parse(req.body);
    const { user, sessionToken, expiresAt } = await completeSignup(token, password);

    res.cookie(config.session.cookieName, sessionToken, sessionCookieOptions(expiresAt));
    res.status(200).json({ user });
});

// Same answer whether or not the email has an account.
authRouter.post("/forgot-password", resetEmailRateLimiter, async (req, res) => {
    const { email } = emailBody.parse(req.body);
    await requestPasswordReset(email);

    res.status(204).end();
});

authRouter.post("/reset-password", async (req, res) => {
    const { token, password } = resetPasswordBody.parse(req.body);
    const { user, sessionToken, expiresAt } = await resetPassword(token, password);

    res.cookie(config.session.cookieName, sessionToken, sessionCookieOptions(expiresAt));
    res.status(200).json({ user });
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

authRouter.patch("/me", requireAuth, async (req, res) => {
    const { userId } = authenticated(req);
    const { name } = updateProfileBody.parse(req.body);
    const user = await updateProfile(userId, name);

    res.status(200).json({ user });
});

authRouter.delete("/me", requireAuth, async (req, res) => {
    const { userId } = authenticated(req);
    await deleteAccount(userId);

    res.clearCookie(config.session.cookieName, clearCookieOptions);
    res.status(204).end();
});
