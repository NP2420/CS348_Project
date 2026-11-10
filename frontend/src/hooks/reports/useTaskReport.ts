import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { TaskReportQuery } from "shared";

import type { ApiError } from "../../api/client.js";
import { fetchTaskReport } from "../../api/reports.js";

export const REPORTS_QUERY_KEY = ["reports"] as const;

// The report for the given filters. Each set of filters is cached separately;
// the previous result stays on screen while a new one loads.
export function useTaskReport(filters: TaskReportQuery) {
    return useQuery<Awaited<ReturnType<typeof fetchTaskReport>>, ApiError>({
        queryKey: [...REPORTS_QUERY_KEY, "tasks", filters],
        queryFn: () => fetchTaskReport(filters),
        placeholderData: keepPreviousData,
    });
}
