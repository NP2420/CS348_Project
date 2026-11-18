import { describe, expect, it, vi } from "vitest";

import { resendTransport } from "../src/lib/mail-transports.js";

const MESSAGE = { to: "avery@example.com", subject: "Hello", text: "Hi Avery" };

describe("Resend transport", () => {
    it("posts the email to Resend with the API key and sender", async () => {
        const fetchMock = vi.fn(() => Promise.resolve(Response.json({ id: "email-id" })));
        vi.stubGlobal("fetch", fetchMock);

        await resendTransport("re_test_key", "Planner <no-reply@example.com>").send(MESSAGE);

        const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
        expect(url).toBe("https://api.resend.com/emails");
        expect(init.method).toBe("POST");
        expect(init.headers).toMatchObject({ Authorization: "Bearer re_test_key" });
        expect(JSON.parse(init.body as string)).toEqual({
            from: "Planner <no-reply@example.com>",
            ...MESSAGE,
        });
    });

    it("fails with Resend's explanation when the email is refused", async () => {
        vi.stubGlobal(
            "fetch",
            vi.fn(() =>
                Promise.resolve(
                    new Response('{"name":"validation_error","message":"Domain not verified"}', {
                        status: 403,
                    }),
                ),
            ),
        );

        await expect(resendTransport("re_test_key", "x@example.com").send(MESSAGE)).rejects.toThrow(
            /403.*Domain not verified/,
        );
    });
});
