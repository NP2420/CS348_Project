import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";

import { createCategory, fetchCategories } from "../../api/categories.js";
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

// Create a category, then refresh the list so every drop-down shows it.
export function useCreateCategory() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: createCategory,
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: CATEGORIES_QUERY_KEY });
        },
    });
}
