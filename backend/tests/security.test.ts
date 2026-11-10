import request from "supertest";
import { describe, expect, it } from "vitest";

import { withTransaction, type IsolationLevel } from "../src/db/transactions.js";
import { app } from "./helpers/app.js";
import { createLoggedInUser } from "./helpers/users.js";
import { taskBody } from "./helpers/tasks.js";

describe("security headers", () => {
    it("sets defensive headers and hides the framework", async () => {
        const res = await request(app).get("/api/health");

        expect(res.headers["x-content-type-options"]).toBe("nosniff");
        expect(res.headers["x-frame-options"]).toBe("DENY");
        expect(res.headers["content-security-policy"]).toContain("default-src 'none'");
        expect(res.headers["referrer-policy"]).toBe("no-referrer");
        expect(res.headers).not.toHaveProperty("x-powered-by");
    });
});

describe("cross-site write protection", () => {
    it("rejects a state-changing request the browser marks as cross-site", async () => {
        const user = await createLoggedInUser();

        const res = await request(app)
            .post("/api/tasks")
            .set("Cookie", user.cookie)
            .set("Sec-Fetch-Site", "cross-site")
            .send(taskBody());

        expect(res.status).toBe(403);
    });

    it("allows the same request from the app itself", async () => {
        const user = await createLoggedInUser();

        const res = await request(app)
            .post("/api/tasks")
            .set("Cookie", user.cookie)
            .set("Sec-Fetch-Site", "same-origin")
            .send(taskBody());

        expect(res.status).toBe(201);
    });

    it("still allows cross-site reads (GET has no side effects)", async () => {
        const res = await request(app).get("/api/health").set("Sec-Fetch-Site", "cross-site");

        expect(res.status).toBe(200);
    });
});

describe("request handling", () => {
    it("rejects bodies over the size limit with 413", async () => {
        const user = await createLoggedInUser();

        const res = await request(app)
            .post("/api/tasks")
            .set("Cookie", user.cookie)
            .send({ ...taskBody(), notes: "x".repeat(200_000) });

        expect(res.status).toBe(413);
        expect(res.body.error.code).toBe("PAYLOAD_TOO_LARGE");
    });

    it("echoes a plain request id but replaces an unsafe one", async () => {
        const plain = await request(app).get("/api/health").set("X-Request-Id", "abc-123");
        const unsafe = await request(app)
            .get("/api/health")
            .set("X-Request-Id", 'bad id" with quotes');

        expect(plain.headers["x-request-id"]).toBe("abc-123");
        expect(unsafe.headers["x-request-id"]).toMatch(/^[0-9a-f-]{36}$/);
    });
});

describe("withTransaction", () => {
    it("refuses an isolation level that isn't on the allowed list", async () => {
        const injected = "SERIALIZABLE; DROP TABLE tasks" as IsolationLevel;

        await expect(withTransaction(() => Promise.resolve(), injected)).rejects.toThrow(
            /Unknown isolation level/,
        );
    });
});
