import { config } from "../../config/index.js";
import { sendEmail } from "../../lib/mailer.js";

function link(path: string, token?: string): string {
    const url = new URL(config.appUrl + path);

    if (token !== undefined) {
        url.searchParams.set("token", token);
    }

    return url.toString();
}

export async function sendFinishSignupEmail(to: string, name: string, token: string) {
    await sendEmail({
        to,
        subject: "Finish creating your Planner account",
        text: [
            `Hi ${name},`,
            "",
            "Choose a password to finish creating your Planner account:",
            link("/complete-signup", token),
            "",
            "The link expires in 24 hours. If you didn't sign up, you can ignore this email.",
        ].join("\n"),
    });
}

// Sent instead of a sign-up link when the address already has an account, so the sign-up
// response itself never reveals that.
export async function sendAccountExistsEmail(to: string, name: string) {
    await sendEmail({
        to,
        subject: "You already have a Planner account",
        text: [
            `Hi ${name},`,
            "",
            "Someone tried to create a Planner account with this email, but you already have one.",
            "",
            `Log in: ${link("/login")}`,
            "",
            "If this wasn't you, you can ignore this email. Nothing about your account has changed.",
        ].join("\n"),
    });
}
