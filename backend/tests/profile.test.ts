import { describe, expect, it } from "vitest";
import request from "supertest";

import { app } from "./helpers/app.js";
import { createLoggedInUser, csrfHeaders } from "./helpers/users.js";

describe("PATCH /api/auth/me/profile", () => {
    it("updates name and timezone", async () => {
        const { cookie } = await createLoggedInUser();

        const res = await request(app)
            .patch("/api/auth/me/profile")
            .set(await csrfHeaders(cookie))
            .send({ name: "Updated Name", timezone: "America/Indianapolis" });

        expect(res.status).toBe(200);
        expect(res.body.user.name).toBe("Updated Name");
        expect(res.body.user.timezone).toBe("America/Indianapolis");
    });

    it("rejects an invalid timezone", async () => {
        const { cookie } = await createLoggedInUser();

        const res = await request(app)
            .patch("/api/auth/me/profile")
            .set(await csrfHeaders(cookie))
            .send({ name: "Updated Name", timezone: "Not/AZone" });

        expect(res.status).toBe(400);
    });

    it("requires authentication", async () => {
        // Carries a valid CSRF pair but no session
        const res = await request(app)
            .patch("/api/auth/me/profile")
            .set(await csrfHeaders())
            .send({ name: "Nobody", timezone: "America/Indianapolis" });

        expect(res.status).toBe(401);
    });
});
