import { useMutationState } from "@tanstack/react-query";
import type { TaskDto, TaskStatus } from "shared";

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

    return { toggleDone, changeStatus, remove, pendingIds };
}
