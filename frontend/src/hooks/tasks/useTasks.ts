import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import type { TaskDto, UpdateTaskBody } from "shared";

import type { fetchCategories } from "../../api/categories.js";
import type { ApiError } from "../../api/client.js";
import { createTask, deleteTask, fetchTasks, updateTask } from "../../api/tasks.js";
import { CATEGORIES_QUERY_KEY } from "../categories/useCategories.js";
import { REPORTS_QUERY_KEY } from "../reports/useTaskReport.js";

export const TASKS_QUERY_KEY = ["tasks"] as const;
export const UPDATE_TASK_MUTATION_KEY = ["tasks", "update"] as const;

type TasksData = Awaited<ReturnType<typeof fetchTasks>>;
type CategoriesData = Awaited<ReturnType<typeof fetchCategories>>;

// The cached list as it was before an optimistic change, so it can be restored.
type Snapshot = { previous: TasksData | undefined };

// The signed-in user's tasks.
export function useTasks() {
    return useQuery<TasksData, ApiError>({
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

// Optimistic updates: change the cached list right away so the screen responds
// instantly, remember what it was, and put it back if the server refuses.
async function changeCachedTasks(
    queryClient: QueryClient,
    change: (tasks: TaskDto[]) => TaskDto[],
): Promise<Snapshot> {
    // Stop an in-flight refetch from overwriting the optimistic change.
    await queryClient.cancelQueries({ queryKey: TASKS_QUERY_KEY });
    const previous = queryClient.getQueryData<TasksData>(TASKS_QUERY_KEY);

    if (previous) {
        queryClient.setQueryData<TasksData>(TASKS_QUERY_KEY, { tasks: change(previous.tasks) });
    }

    return { previous };
}

function restoreCachedTasks(queryClient: QueryClient, snapshot: Snapshot | undefined): void {
    if (snapshot?.previous) {
        queryClient.setQueryData(TASKS_QUERY_KEY, snapshot.previous);
    }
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
    const queryClient = useQueryClient();
    const invalidate = useInvalidateTasks();

    return useMutation<
        Awaited<ReturnType<typeof updateTask>>,
        ApiError,
        { id: string; input: UpdateTaskBody },
        Snapshot
    >({
        mutationKey: UPDATE_TASK_MUTATION_KEY,
        mutationFn: ({ id, input }) => updateTask(id, input),
        onMutate: ({ id, input }) => {
            const { version: _version, ...fields } = input;
            const categories = queryClient.getQueryData<CategoriesData>(CATEGORIES_QUERY_KEY);
            const category = categories?.categories.find((c) => c.id === fields.categoryId);

            return changeCachedTasks(queryClient, (tasks) =>
                tasks.map((task) =>
                    task.id === id
                        ? {
                              ...task,
                              ...fields,
                              categoryName: category?.name ?? null,
                              categoryColor: category?.color ?? null,
                              completedAt:
                                  fields.status === "done"
                                      ? (task.completedAt ?? new Date().toISOString())
                                      : null,
                          }
                        : task,
                ),
            );
        },
        onError: (_error, _variables, snapshot) => {
            restoreCachedTasks(queryClient, snapshot);
        },
        // Refetch either way: on success to get the new version, on error
        // (e.g. a 409) because our copy is out of date.
        onSettled: invalidate,
    });
}

export function useDeleteTask() {
    const queryClient = useQueryClient();
    const invalidate = useInvalidateTasks();

    return useMutation<Awaited<ReturnType<typeof deleteTask>>, ApiError, string, Snapshot>({
        mutationFn: deleteTask,
        onMutate: (id) =>
            changeCachedTasks(queryClient, (tasks) => tasks.filter((task) => task.id !== id)),
        onError: (_error, _id, snapshot) => {
            restoreCachedTasks(queryClient, snapshot);
        },
        onSettled: invalidate,
    });
}
