import { useQuery } from "@tanstack/react-query";

import { fetchCategories } from "../../api/categories.js";
import type { ApiError } from "../../api/client.js";

export const CATEGORIES_QUERY_KEY = ["categories"] as const;

// The signed-in user's categories, loaded from the database.
// React Query caches the result, so several drop-downs on one page share a single request.
export function useCategories() {
    return useQuery<Awaited<ReturnType<typeof fetchCategories>>, ApiError>({
        queryKey: CATEGORIES_QUERY_KEY,
        queryFn: fetchCategories,
    });
}
