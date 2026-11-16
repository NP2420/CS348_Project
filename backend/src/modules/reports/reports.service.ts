import type { TaskReportQuery, TaskReportSummary } from "shared";

import { withTransaction } from "../../db/transactions.js";
import { findReportTasks, summarizeReportTasks } from "./reports.queries.js";
import type { TaskRecord } from "../tasks/task.types.js";

type TaskReport = {
    summary: TaskReportSummary;
    tasks: TaskRecord[];
};

// Run both report queries in one REPEATABLE READ transaction so the task
// rows and summary use the same database snapshot.
export async function getTaskReport(userId: string, filters: TaskReportQuery): Promise<TaskReport> {
    return withTransaction(async (client) => {
        const tasks = await findReportTasks(userId, filters, client);
        const summary = await summarizeReportTasks(userId, filters, client);

        return { summary, tasks };
    }, "REPEATABLE READ");
}
