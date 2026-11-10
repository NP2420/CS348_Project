import { taskReportResponse, type TaskReportQuery } from "shared";

import { apiFetch } from "./client.js";

// GET /api/reports/tasks with only the filters that are set in the query string.
export async function fetchTaskReport(filters: TaskReportQuery) {
    const params = new URLSearchParams();

    for (const [key, value] of Object.entries(filters)) {
        if (value !== undefined) {
            params.set(key, String(value));
        }
    }

    const query = params.toString();

    return apiFetch(`/reports/tasks${query === "" ? "" : `?${query}`}`, taskReportResponse);
}
