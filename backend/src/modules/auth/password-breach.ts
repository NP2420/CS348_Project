import { createHash } from "node:crypto";

import { logger } from "../../lib/logger.js";

const RANGE_URL = "https://api.pwnedpasswords.com/range/";
const TIMEOUT_MS = 2000;

// Have I Been Pwned's k-anonymity API: only the first 5 hex characters of the SHA-1 hash are
// sent, and the response lists every breached hash with that prefix. Padding adds fake entries
// (count 0) so the response size doesn't hint at the prefix either.
async function isInPwnedPasswords(password: string): Promise<boolean> {
    const hash = createHash("sha1").update(password).digest("hex").toUpperCase();
    const prefix = hash.slice(0, 5);
    const suffix = hash.slice(5);

    const response = await fetch(RANGE_URL + prefix, {
        headers: { "Add-Padding": "true", "User-Agent": "Planner" },
        signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    if (!response.ok) {
        throw new Error(`Pwned Passwords responded with ${String(response.status)}`);
    }

    const body = await response.text();

    return body.split("\n").some((line) => {
        const [lineSuffix, count] = line.trim().split(":");
        return lineSuffix === suffix && Number(count) > 0;
    });
}

// Fails open: if the service is slow or down, sign-up and reset still work. The other password
// rules still apply, and blocking every sign-up on a third party would be worse.
export async function isPasswordBreached(password: string): Promise<boolean> {
    try {
        return await isInPwnedPasswords(password);
    } catch (error) {
        logger.warn({ err: error }, "Breached-password check failed; allowing the password");
        return false;
    }
}
