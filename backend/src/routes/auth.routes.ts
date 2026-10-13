import { Router } from "express";
import {
    changeEmailBody,
    changePasswordBody,
    deleteAccountBody,
    forgotPasswordBody,
    loginBody,
    registerBody,
    resendVerificationBody,
    resetPasswordBody,
    updateProfileBody,
    updateThemeBody,
    verifyEmailBody,
} from "shared";

import { config } from "../config/index.js";
import { authenticated, requireAuth } from "../middleware/auth.js";
import { issueCsrfToken } from "../middleware/csrf.js";
import {
    accountSecurityRateLimiter,
    forgotPasswordRateLimiter,
    loginRateLimiter,
    registerRateLimiter,
    resendVerificationRateLimiter,
} from "../middleware/rate-limit.js";
import {
    deleteAccount,
    getCurrentUser,
    loginUser,
    logoutUser,
    registerUser,
} from "../services/auth/auth.service.js";
import { resendVerification, verifyEmail } from "../services/auth/email-verification.service.js";
import { forgotPassword, resetPassword } from "../services/auth/password-reset.service.js";
import {
    changePassword,
    requestEmailChange,
    updateProfile,
    updateTheme,
} from "../services/auth/profile.service.js";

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

    res.cookie(config.session.cookieName, sessionToken, sessionCookieOptions(expiresAt));
    // Rotated so a token an attacker may have fixated before login stops
    // being valid afterward.
    issueCsrfToken(res);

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
    issueCsrfToken(res);
    res.status(204).end();
});

// Consumes a signup or email-change verification token.
// No session required (the token identifies the account)
authRouter.post("/verify-email", async (req, res) => {
    const { token } = verifyEmailBody.parse(req.body);
    await verifyEmail(token);

    res.status(204).end();
});

// Re-sends a signup verification email. Always responds the same way.
authRouter.post("/resend-verification", resendVerificationRateLimiter, async (req, res) => {
    const { email } = resendVerificationBody.parse(req.body);
    await resendVerification(email);

    res.status(204).end();
});

// Sends a password reset link if the account exists. Always responds the same way.
authRouter.post("/forgot-password", forgotPasswordRateLimiter, async (req, res) => {
    const { email } = forgotPasswordBody.parse(req.body);
    await forgotPassword(email);

    res.status(204).end();
});

// Consumes a password reset token. No session required (the token identifies the account).
authRouter.post("/reset-password", async (req, res) => {
    const { token, newPassword } = resetPasswordBody.parse(req.body);
    await resetPassword(token, newPassword);

    res.status(204).end();
});

// Retrieve the currently authenticated user
authRouter.get("/me", requireAuth, async (req, res) => {
    const { userId } = authenticated(req);
    const user = await getCurrentUser(userId);

    res.status(200).json({ user });
});

// Delete the currently authenticated user's account. Requires typing the
// account's current name and password as an explicit-intent confirmation.
authRouter.delete("/me", requireAuth, accountSecurityRateLimiter, async (req, res) => {
    const { userId } = authenticated(req);
    const input = deleteAccountBody.parse(req.body);
    await deleteAccount(userId, input);

    res.clearCookie(config.session.cookieName, clearCookieOptions);
    issueCsrfToken(res);
    res.status(204).end();
});

// Updates display name and timezone
authRouter.patch("/me/profile", requireAuth, async (req, res) => {
    const { userId } = authenticated(req);
    const input = updateProfileBody.parse(req.body);
    const user = await updateProfile(userId, input);

    res.status(200).json({ user });
});

// Changes the password immediately; revokes every other session
authRouter.patch("/me/password", requireAuth, accountSecurityRateLimiter, async (req, res) => {
    const { userId, sessionTokenHash } = authenticated(req);
    const input = changePasswordBody.parse(req.body);
    await changePassword(userId, input, sessionTokenHash);

    res.status(204).end();
});

// Sends a confirmation link to the new address; the email doesn't change until it's clicked
authRouter.patch("/me/email", requireAuth, accountSecurityRateLimiter, async (req, res) => {
    const { userId } = authenticated(req);
    const input = changeEmailBody.parse(req.body);
    await requestEmailChange(userId, input);

    res.status(204).end();
});

// Updates the user's theme mode and/or custom colors
authRouter.patch("/me/theme", requireAuth, async (req, res) => {
    const { userId } = authenticated(req);
    const input = updateThemeBody.parse(req.body);
    const user = await updateTheme(userId, input);

    res.status(200).json({ user });
});
