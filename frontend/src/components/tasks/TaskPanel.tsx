import { useEffect, useEffectEvent, useState } from "react";
import type { CreateTaskBody, TaskDto } from "shared";

import { useCreateTask, useUpdateTask } from "../../hooks/tasks/useTasks.js";
import Icon from "../ui/Icon.js";
import { useToast } from "../ui/toast-context.js";
import TaskForm from "./TaskForm.js";

export type PanelState =
    { mode: "create"; categoryId?: string | undefined } | { mode: "edit"; task: TaskDto } | null;

type TaskPanelProps = {
    state: PanelState;
    onClose: () => void;
    /** Delete the open task. The page owns this so its Undo toast outlives the panel. */
    onDelete: (task: TaskDto) => void;
};

// A panel on the right side of the screen for creating or editing one task.
// It doesn't block the page: the list stays visible, and clicking another row
// switches the panel to that task. Escape or Cancel closes it.
function TaskPanel({ state, onClose, onDelete }: TaskPanelProps) {
    const createTask = useCreateTask();
    const updateTask = useUpdateTask();
    const toast = useToast();
    // Changing the key remounts the create form, which clears it after a save.
    const [createFormKey, setCreateFormKey] = useState(0);

    const editing = state?.mode === "edit" ? state.task : null;

    function close() {
        createTask.reset();
        updateTask.reset();
        onClose();
    }

    // Escape closes the panel.
    const closeOnEscape = useEffectEvent(() => {
        close();
    });

    useEffect(() => {
        if (state === null) {
            return;
        }

        function onKeyDown(event: KeyboardEvent) {
            if (event.key === "Escape" && !event.defaultPrevented) {
                closeOnEscape();
            }
        }

        window.addEventListener("keydown", onKeyDown);

        return () => {
            window.removeEventListener("keydown", onKeyDown);
        };
    }, [state]);

    if (state === null) {
        return null;
    }

    // The category a new task starts in (set when "+" is used on a category).
    const newTaskCategoryId = state.mode === "create" ? state.categoryId : undefined;

    function handleCreate(values: CreateTaskBody) {
        createTask.mutate(values, {
            onSuccess: ({ task }) => {
                setCreateFormKey((key) => key + 1);
                toast(`Added "${task.title}"`);
            },
        });
    }

    function handleUpdate(task: TaskDto, values: CreateTaskBody) {
        updateTask.mutate(
            { id: task.id, input: { ...values, version: task.version } },
            {
                onSuccess: () => {
                    close();
                    toast("Changes saved");
                },
            },
        );
    }

    return (
        <aside className="task-panel" aria-labelledby="task-panel-title">
            <h2 id="task-panel-title">{editing ? "Edit task" : "New task"}</h2>

            {editing ? (
                <TaskForm
                    // A different task (or a newer version) gets a fresh form.
                    key={`${editing.id}:${String(editing.version)}`}
                    initial={editing}
                    submitLabel="Save changes"
                    pendingLabel="Saving..."
                    isPending={updateTask.isPending}
                    error={updateTask.error}
                    onSubmit={(values) => {
                        handleUpdate(editing, values);
                    }}
                    onCancel={close}
                    extraAction={
                        <button
                            type="button"
                            className="button-danger"
                            onClick={() => {
                                close();
                                onDelete(editing);
                            }}
                        >
                            <Icon name="trash" />
                            Delete
                        </button>
                    }
                />
            ) : (
                <TaskForm
                    key={`${String(createFormKey)}:${newTaskCategoryId ?? ""}`}
                    defaultCategoryId={newTaskCategoryId}
                    submitLabel="Add task"
                    pendingLabel="Adding..."
                    isPending={createTask.isPending}
                    error={createTask.error}
                    onSubmit={handleCreate}
                    onCancel={close}
                />
            )}
        </aside>
    );
}

export default TaskPanel;
