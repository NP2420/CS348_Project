import { useMutationState } from "@tanstack/react-query";
import type { CreateTaskBody, TaskDto, TaskStatus } from "shared";

import { useToast } from "../../components/ui/toast-context.js";
import { editableFields } from "../../lib/task-fields.js";
import {
    UPDATE_TASK_MUTATION_KEY,
    useCreateTask,
    useDeleteTask,
    useUpdateTask,
} from "./useTasks.js";

// Quick actions on a task (complete, reopen, delete), each confirmed by a
// toast with an Undo button instead of an "are you sure?" dialog.
// Changes appear instantly (see the optimistic updates in useTasks).
export function useTaskActions() {
    const createTask = useCreateTask();
    const updateTask = useUpdateTask();
    const deleteTask = useDeleteTask();
    const toast = useToast();

    // Ids of tasks with an update still on its way to the server. Their
    // checkboxes are disabled until it lands: a second click before then would
    // carry an outdated version and be rejected as a conflict.
    const pendingIds = new Set(
        useMutationState({
            filters: { mutationKey: UPDATE_TASK_MUTATION_KEY, status: "pending" },
            select: (mutation) => (mutation.state.variables as { id: string } | undefined)?.id,
        }).filter((id) => id !== undefined),
    );

    function showError(error: Error) {
        toast(error.message, { tone: "error" });
    }

    // Set a task's status. `undoTo` is the status that Undo goes back to;
    // omit it for the Undo itself, so undoing doesn't offer another undo.
    function setStatus(task: TaskDto, status: TaskStatus, undoTo?: TaskStatus) {
        updateTask
            .mutateAsync({
                id: task.id,
                input: { ...editableFields(task), status, version: task.version },
            })
            .then(({ task: saved }) => {
                if (undoTo === undefined) {
                    return;
                }

                toast(
                    status === "done"
                        ? `Completed "${saved.title}"`
                        : status === "in_progress"
                          ? `Started "${saved.title}"`
                          : `Reopened "${saved.title}"`,
                    {
                        action: {
                            label: "Undo",
                            // `saved` has the new version, so the undo isn't seen as a conflict.
                            onClick: () => {
                                setStatus(saved, undoTo);
                            },
                        },
                    },
                );
            })
            .catch(showError);
    }

    function toggleDone(task: TaskDto) {
        setStatus(task, task.status === "done" ? "todo" : "done", task.status);
    }

    // Pick any status from the status menu.
    function changeStatus(task: TaskDto, status: TaskStatus) {
        if (status !== task.status) {
            setStatus(task, status, task.status);
        }
    }

    function remove(task: TaskDto) {
        deleteTask
            .mutateAsync(task.id)
            .then(() => {
                toast(`Deleted "${task.title}"`, {
                    action: {
                        label: "Undo",
                        // Re-create it with the same details (it gets a new id).
                        onClick: () => {
                            createTask
                                .mutateAsync(editableFields(task))
                                .then(() => {
                                    toast(`Restored "${task.title}"`);
                                })
                                .catch(showError);
                        },
                    },
                });
            })
            .catch(showError);
    }

    // Change the same fields on several tasks at once (the bulk bar). One toast
    // covers the whole batch, and its Undo puts every task back as it was.
    async function updateMany(
        tasks: readonly TaskDto[],
        patch: Partial<CreateTaskBody>,
        message: string,
    ) {
        const results = await Promise.allSettled(
            tasks.map((task) =>
                updateTask.mutateAsync({
                    id: task.id,
                    input: { ...editableFields(task), ...patch, version: task.version },
                }),
            ),
        );
        const saved = results.flatMap((result, index) => {
            const original = tasks[index];

            return result.status === "fulfilled" && original
                ? [{ original, saved: result.value.task }]
                : [];
        });

        if (saved.length < tasks.length) {
            toast(
                `${String(tasks.length - saved.length)} of ${String(tasks.length)} tasks couldn't be updated`,
                {
                    tone: "error",
                },
            );
        }

        if (saved.length === 0) {
            return;
        }

        toast(message, {
            action: {
                label: "Undo",
                onClick: () => {
                    // `saved` has the new versions, so the undo isn't seen as a conflict.
                    Promise.allSettled(
                        saved.map(({ original, saved: current }) =>
                            updateTask.mutateAsync({
                                id: current.id,
                                input: { ...editableFields(original), version: current.version },
                            }),
                        ),
                    ).catch(() => undefined);
                },
            },
        });
    }

    async function removeMany(tasks: readonly TaskDto[]) {
        const results = await Promise.allSettled(
            tasks.map((task) => deleteTask.mutateAsync(task.id)),
        );
        const removed = tasks.filter((_, index) => results[index]?.status === "fulfilled");

        if (removed.length < tasks.length) {
            toast(
                `${String(tasks.length - removed.length)} of ${String(tasks.length)} tasks couldn't be deleted`,
                {
                    tone: "error",
                },
            );
        }

        if (removed.length === 0) {
            return;
        }

        toast(`Deleted ${String(removed.length)} ${removed.length === 1 ? "task" : "tasks"}`, {
            action: {
                label: "Undo",
                // Re-create them with the same details (they get new ids).
                onClick: () => {
                    Promise.allSettled(
                        removed.map((task) => createTask.mutateAsync(editableFields(task))),
                    )
                        .then(() => {
                            toast(
                                `Restored ${String(removed.length)} ${removed.length === 1 ? "task" : "tasks"}`,
                            );
                        })
                        .catch(() => undefined);
                },
            },
        });
    }

    return { toggleDone, changeStatus, remove, updateMany, removeMany, pendingIds };
}
