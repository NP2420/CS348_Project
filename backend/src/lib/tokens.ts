import { createHash } from "node:crypto";

// Generic SHA-256 hasher used for session and email-verification tokens alike.
export function hashToken(token: string): string {
    return createHash("sha256").update(token).digest("hex");
}
