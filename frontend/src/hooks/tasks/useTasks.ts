import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { UpdateTaskBody } from "shared";

import type { ApiError } from "../../api/client.js";
import { createTask, deleteTask, fetchTasks, updateTask } from "../../api/tasks.js";
import { REPORTS_QUERY_KEY } from "../reports/useTaskReport.js";

export const TASKS_QUERY_KEY = ["tasks"] as const;

// The signed-in user's tasks.
export function useTasks() {
    return useQuery<Awaited<ReturnType<typeof fetchTasks>>, ApiError>({
        queryKey: TASKS_QUERY_KEY,
        queryFn: fetchTasks,
    });
}

// After any change, refetch the task list and any cached reports so both show
// what's in the database (this is what makes the report's "after" correct).
function useInvalidateTasks() {
    const queryClient = useQueryClient();

    return () =>
        Promise.all([
            queryClient.invalidateQueries({ queryKey: TASKS_QUERY_KEY }),
            queryClient.invalidateQueries({ queryKey: REPORTS_QUERY_KEY }),
        ]);
}

export function useCreateTask() {
    const invalidate = useInvalidateTasks();

    return useMutation<
        Awaited<ReturnType<typeof createTask>>,
        ApiError,
        Parameters<typeof createTask>[0]
    >({
        mutationFn: createTask,
        onSuccess: invalidate,
    });
}

export function useUpdateTask() {
    const invalidate = useInvalidateTasks();

    return useMutation<
        Awaited<ReturnType<typeof updateTask>>,
        ApiError,
        { id: string; input: UpdateTaskBody }
    >({
        mutationFn: ({ id, input }) => updateTask(id, input),
        // Refetch on errors too: a 409 means our copy is stale.
        onSettled: invalidate,
    });
}

export function useDeleteTask() {
    const invalidate = useInvalidateTasks();

    return useMutation<Awaited<ReturnType<typeof deleteTask>>, ApiError, string>({
        mutationFn: deleteTask,
        onSettled: invalidate,
    });
}
