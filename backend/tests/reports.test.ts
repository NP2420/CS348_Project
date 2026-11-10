import request from "supertest";
import { taskReportResponse } from "shared";
import { beforeEach, describe, expect, it } from "vitest";

import { app } from "./helpers/app.js";
import { createTask, daysFromNow } from "./helpers/tasks.js";
import { createCategory, createLoggedInUser, type LoggedInUser } from "./helpers/users.js";

let user: LoggedInUser;
let chem: string;
let work: string;

async function report(query: Record<string, string> = {}, cookie = user.cookie) {
    const res = await request(app).get("/api/reports/tasks").query(query).set("Cookie", cookie);

    return res;
}

async function okReport(query: Record<string, string> = {}) {
    const res = await report(query);
    expect(res.status).toBe(200);

    return taskReportResponse.parse(res.body);
}

// A small fixed data set for every test in this file.
beforeEach(async () => {
    user = await createLoggedInUser();
    chem = await createCategory(user.userId, "Chemistry");
    work = await createCategory(user.userId, "Work");

    await createTask(user.cookie, {
        title: "Problem set",
        categoryId: chem,
        priority: 5,
        estMinutes: 90,
        dueAt: daysFromNow(2),
    });
    await createTask(user.cookie, {
        title: "Lab report",
        categoryId: chem,
        priority: 4,
        estMinutes: 120,
        dueAt: daysFromNow(5),
        status: "in_progress",
    });
    await createTask(user.cookie, {
        title: "Read chapter",
        categoryId: chem,
        priority: 2,
        estMinutes: 45,
        dueAt: daysFromNow(9),
    });
    await createTask(user.cookie, {
        title: "Timesheet",
        categoryId: work,
        priority: 4,
        estMinutes: 10,
        dueAt: daysFromNow(-1),
    });
    await createTask(user.cookie, {
        title: "Old homework",
        categoryId: chem,
        priority: 3,
        estMinutes: 30,
        dueAt: daysFromNow(-3),
        status: "done",
    });
    await createTask(user.cookie, { title: "Someday", priority: 1, estMinutes: null });
});

describe("GET /api/reports/tasks", () => {
    it("requires a session", async () => {
        const res = await request(app).get("/api/reports/tasks");

        expect(res.status).toBe(401);
    });

    it("with no filters, reports every task with totals computed in SQL", async () => {
        const { summary, tasks } = await okReport();

        expect(tasks).toHaveLength(6);
        expect(summary).toEqual({
            count: 6,
            totalMinutes: 295, // 90 + 120 + 45 + 10 + 30 (the null estimate counts as 0)
            avgPriority: 3.17, // 19 / 6, rounded to 2 places
            doneCount: 1,
            overdueCount: 1, // Timesheet; Old homework is overdue but done
        });
    });

    it("filters by a priority range", async () => {
        const { tasks } = await okReport({ priorityMin: "4", priorityMax: "5" });

        expect(tasks.map((t) => t.title).sort()).toEqual([
            "Lab report",
            "Problem set",
            "Timesheet",
        ]);
    });

    it("combines filters: priority range + category + due-date range", async () => {
        const { summary, tasks } = await okReport({
            priorityMin: "4",
            priorityMax: "5",
            categoryId: chem,
            dueFrom: daysFromNow(0),
            dueTo: daysFromNow(14),
        });

        expect(tasks.map((t) => t.title)).toEqual(["Problem set", "Lab report"]); // soonest first
        expect(summary).toMatchObject({ count: 2, totalMinutes: 210, avgPriority: 4.5 });
    });

    it("filters by status", async () => {
        const { tasks } = await okReport({ status: "in_progress" });

        expect(tasks.map((t) => t.title)).toEqual(["Lab report"]);
    });

    it("a date range excludes tasks without a due date", async () => {
        const { tasks } = await okReport({ dueFrom: daysFromNow(-30), dueTo: daysFromNow(30) });

        expect(tasks.map((t) => t.title)).not.toContain("Someday");
        expect(tasks).toHaveLength(5);
    });

    it("returns zero totals, not nulls, when nothing matches", async () => {
        const { summary, tasks } = await okReport({ status: "done", categoryId: work });

        expect(tasks).toEqual([]);
        expect(summary).toEqual({
            count: 0,
            totalMinutes: 0,
            avgPriority: null,
            doneCount: 0,
            overdueCount: 0,
        });
    });

    it("reflects a change to the data (before and after)", async () => {
        const filters = { priorityMin: "4", priorityMax: "5", categoryId: chem };
        const before = await okReport(filters);
        expect(before.summary.count).toBe(2);

        const readChapter = (await okReport({ priorityMax: "2", categoryId: chem })).tasks[0];
        if (!readChapter) throw new Error("fixture missing");
        const edit = await request(app)
            .put(`/api/tasks/${readChapter.id}`)
            .set("Cookie", user.cookie)
            .send({ ...readChapter, priority: 5 });
        expect(edit.status).toBe(200);

        const after = await okReport(filters);
        expect(after.summary.count).toBe(3);
        expect(after.tasks.map((t) => t.title)).toContain("Read chapter");
    });

    it("never includes another user's tasks", async () => {
        const other = await createLoggedInUser();
        await createTask(other.cookie, { title: "Not yours", priority: 5 });

        const { tasks } = await okReport({ priorityMin: "5" });

        expect(tasks.map((t) => t.title)).toEqual(["Problem set"]);
    });

    it.each([
        ["min priority above max", { priorityMin: "5", priorityMax: "2" }, "priorityMax"],
        ["priority out of range", { priorityMin: "9" }, "priorityMin"],
        ["a non-numeric priority", { priorityMin: "high" }, "priorityMin"],
        ["an unknown status", { status: "archived" }, "status"],
        ["start date after end date", { dueFrom: daysFromNow(5), dueTo: daysFromNow(1) }, "dueTo"],
        ["SQL in the category id", { categoryId: "1' OR '1'='1" }, "categoryId"],
    ])("rejects %s with 400", async (_label, query, field) => {
        const res = await report(query);

        expect(res.status).toBe(400);
        expect(res.body.error.details.fieldErrors).toHaveProperty(field);
    });
});
