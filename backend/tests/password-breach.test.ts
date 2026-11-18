import { createHash } from "node:crypto";

import { describe, expect, it, vi } from "vitest";

import { isPasswordBreached } from "../src/modules/auth/password-breach.js";

const PASSWORD = "correct horse battery staple";
const HASH = createHash("sha1").update(PASSWORD).digest("hex").toUpperCase();

function respondWith(body: string, status = 200) {
    const fetchMock = vi.fn(() => Promise.resolve(new Response(body, { status })));
    vi.stubGlobal("fetch", fetchMock);
    return fetchMock;
}

describe("breached-password check", () => {
    it("sends only the first 5 characters of the hash", async () => {
        const fetchMock = respondWith("");

        await isPasswordBreached(PASSWORD);

        const [url] = fetchMock.mock.calls[0] as unknown as [string];
        expect(url).toBe(`https://api.pwnedpasswords.com/range/${HASH.slice(0, 5)}`);
        expect(url).not.toContain(HASH.slice(5));
    });

    it("finds the password when its suffix is listed with a count", async () => {
        respondWith(`0000000000000000000000000000000000A:3\r\n${HASH.slice(5)}:42\r\n`);

        expect(await isPasswordBreached(PASSWORD)).toBe(true);
    });

    it("ignores padding entries, which have a count of 0", async () => {
        respondWith(`${HASH.slice(5)}:0\r\n`);

        expect(await isPasswordBreached(PASSWORD)).toBe(false);
    });

    it("allows the password when the service fails or errors", async () => {
        respondWith("", 503);
        expect(await isPasswordBreached(PASSWORD)).toBe(false);

        vi.stubGlobal(
            "fetch",
            vi.fn(() => Promise.reject(new Error("network down"))),
        );
        expect(await isPasswordBreached(PASSWORD)).toBe(false);
    });
});
