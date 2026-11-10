import type { TaskReportQuery, TaskReportSummary } from "shared";

import { withTransaction } from "../../db/transactions.js";
import { findReportTasks, summarizeReportTasks } from "../../repositories/reports.repository.js";
import type { TaskRecord } from "../../types/task.js";

type TaskReport = {
    summary: TaskReportSummary;
    tasks: TaskRecord[];
};

// Run the report's two queries (rows and totals) in one REPEATABLE READ
// transaction, so both read the same snapshot of the data. Under the default
// READ COMMITTED, a task saved between the two queries could appear in one and
// not the other, and the totals wouldn't match the rows shown.
export async function getTaskReport(userId: string, filters: TaskReportQuery): Promise<TaskReport> {
    return withTransaction(async (client) => {
        const tasks = await findReportTasks(userId, filters, client);
        const summary = await summarizeReportTasks(userId, filters, client);

        return { summary, tasks };
    }, "REPEATABLE READ");
}
