import { Router } from "express";
import { taskReportQuery } from "shared";

import { authenticated, requireAuth } from "../middleware/auth.middleware.js";
import { getTaskReport } from "../services/reports/reports.service.js";

export const reportsRouter = Router();

// Every route here needs a signed-in user; the report only covers their tasks.
reportsRouter.use(requireAuth);

// Requirement 2: tasks matching the filters in the query string, plus totals.
// e.g. GET /api/reports/tasks?priorityMin=4&categoryId=...&dueTo=...
reportsRouter.get("/tasks", async (req, res) => {
    const { userId } = authenticated(req);
    const filters = taskReportQuery.parse(req.query);
    const report = await getTaskReport(userId, filters);

    res.status(200).json(report);
});
