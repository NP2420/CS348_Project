import { useMutation, useQueryClient } from "@tanstack/react-query";

import { deleteCategory, updateCategory } from "../../api/categories.js";
import type { ApiError } from "../../api/client.js";
import { REPORTS_QUERY_KEY } from "../reports/useTaskReport.js";
import { TASKS_QUERY_KEY } from "../tasks/useTasks.js";
import { CATEGORIES_QUERY_KEY } from "./useCategories.js";

// A renamed or deleted category changes what task rows and reports display
// (the category name, or "none"), so all three caches are refreshed afterwards.
function useRefreshCategoryData() {
    const queryClient = useQueryClient();

    return () =>
        Promise.all([
            queryClient.invalidateQueries({ queryKey: CATEGORIES_QUERY_KEY }),
            queryClient.invalidateQueries({ queryKey: TASKS_QUERY_KEY }),
            queryClient.invalidateQueries({ queryKey: REPORTS_QUERY_KEY }),
        ]);
}

export function useUpdateCategory() {
    const refresh = useRefreshCategoryData();

    return useMutation<
        Awaited<ReturnType<typeof updateCategory>>,
        ApiError,
        { id: string; input: Parameters<typeof updateCategory>[1] }
    >({
        mutationFn: ({ id, input }) => updateCategory(id, input),
        onSuccess: refresh,
    });
}

export function useDeleteCategory() {
    const refresh = useRefreshCategoryData();

    return useMutation<Awaited<ReturnType<typeof deleteCategory>>, ApiError, string>({
        mutationFn: deleteCategory,
        onSuccess: refresh,
    });
}
