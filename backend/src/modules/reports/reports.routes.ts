import { Router } from "express";
import { taskReportQuery } from "shared";

import { authenticated, requireAuth } from "../auth/auth.middleware.js";
import { getTaskReport } from "./reports.service.js";

export const reportsRouter = Router();

reportsRouter.use(requireAuth);

// [Stage 2] Requirement 2: Return tasks matching the query filters, plus summary totals.
// GET /api/reports/tasks?priorityMin=4&categoryId=...&dueTo=...
reportsRouter.get("/tasks", async (req, res) => {
    const { userId } = authenticated(req);
    const filters = taskReportQuery.parse(req.query);
    const report = await getTaskReport(userId, filters);

    res.status(200).json(report);
});
