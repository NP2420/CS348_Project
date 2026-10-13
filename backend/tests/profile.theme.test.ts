import { describe, expect, it } from "vitest";
import request from "supertest";

import { app } from "./helpers/app.js";
import { createLoggedInUser, csrfHeaders } from "./helpers/users.js";

describe("PATCH /api/auth/me/theme", () => {
    it("persists a full custom theme", async () => {
        const { cookie } = await createLoggedInUser();

        const theme = {
            mode: "dark",
            primary: "#4338CA",
            accent: "#B2447A",
            background: "#1B2430",
        };

        const res = await request(app)
            .patch("/api/auth/me/theme")
            .set(await csrfHeaders(cookie))
            .send(theme);

        expect(res.status).toBe(200);
        expect(res.body.user.theme).toEqual(theme);

        const meRes = await request(app).get("/api/auth/me").set("Cookie", cookie);
        expect(meRes.body.user.theme).toEqual(theme);
    });

    it("rejects an invalid hex color", async () => {
        const { cookie } = await createLoggedInUser();

        const res = await request(app)
            .patch("/api/auth/me/theme")
            .set(await csrfHeaders(cookie))
            .send({ mode: "system", primary: "not-a-color", accent: null, background: null });

        expect(res.status).toBe(400);
    });
});
