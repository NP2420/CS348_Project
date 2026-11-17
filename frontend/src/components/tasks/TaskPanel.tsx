import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { CreateTaskBody, TaskDto } from "shared";

import { useCreateTask, useUpdateTask } from "../../hooks/tasks/useTasks.js";
import Icon from "../ui/Icon.js";
import { useToast } from "../ui/toast-context.js";
import { NEW_TASK_DRAFT, useTaskDrafts } from "./task-drafts-context.js";
import TaskForm from "./TaskForm.js";
import { taskFormValues, unsavedChanges } from "./task-form-values.js";

export type PanelState =
    { mode: "create"; categoryId?: string | undefined } | { mode: "edit"; task: TaskDto } | null;

type TaskPanelProps = {
    state: PanelState;
    onClose: () => void;
    /** Delete the open task. The page owns this so its Undo toast outlives the panel. */
    onDelete: (task: TaskDto) => void;
};

// Clicks on these leave the panel open: rows and New task switch what it shows,
// and a dialog (e.g. the shortcuts list) sits on top of it.
const KEEPS_PANEL_OPEN = "tr[data-task-id], [data-keeps-task-panel], dialog";

// A panel on the right side of the screen for creating or editing one task.
// It doesn't block the page: the list stays visible, and clicking another row
// switches the panel to that task. Clicking elsewhere or Escape closes it but keeps
// any unsaved edits for next time; Cancel throws them away.
function TaskPanel({ state, onClose, onDelete }: TaskPanelProps) {
    const createTask = useCreateTask();
    const updateTask = useUpdateTask();
    const toast = useToast();
    const { drafts, setDraft } = useTaskDrafts();
    // Changing the key remounts the create form, which clears it after a save.
    const [createFormKey, setCreateFormKey] = useState(0);
    // Set by presses inside the panel, including in its dropdowns, which React
    // renders elsewhere in the page but still bubbles through the panel.
    const pressedInside = useRef(false);
    const pressedOutside = useRef(false);

    const editing = state?.mode === "edit" ? state.task : null;
    const draftKey = editing ? editing.id : NEW_TASK_DRAFT;

    function close() {
        createTask.reset();
        updateTask.reset();
        onClose();
    }

    function discardAndClose() {
        setDraft(draftKey, null);
        close();
    }

    const closeFromOutside = useEffectEvent(() => {
        close();
    });

    const isOpen = state !== null;

    useEffect(() => {
        if (!isOpen) {
            return;
        }

        // Forget a press from before the panel opened (e.g. on the button that opened it).
        pressedOutside.current = false;

        function onKeyDown(event: KeyboardEvent) {
            if (event.key === "Escape" && !event.defaultPrevented) {
                closeFromOutside();
            }
        }

        // Decided on pointerdown, so dragging to select text in the panel and letting
        // go outside it doesn't count. Keyboard clicks have no pointerdown and are ignored.
        function onPointerDown(event: PointerEvent) {
            pressedOutside.current =
                !pressedInside.current &&
                !(event.target instanceof Element && event.target.closest(KEEPS_PANEL_OPEN));
            pressedInside.current = false;
        }

        // Closed on click rather than pointerdown, so the page doesn't reflow (the
        // panel takes up room) between pressing a button and the click landing on it.
        function onClick() {
            if (pressedOutside.current) {
                closeFromOutside();
            }

            pressedOutside.current = false;
        }

        window.addEventListener("keydown", onKeyDown);
        document.addEventListener("pointerdown", onPointerDown);
        document.addEventListener("click", onClick);

        return () => {
            window.removeEventListener("keydown", onKeyDown);
            document.removeEventListener("pointerdown", onPointerDown);
            document.removeEventListener("click", onClick);
        };
    }, [isOpen]);

    if (state === null) {
        return null;
    }

    // The category a new task starts in (set when "+" is used on a category).
    const newTaskCategoryId = state.mode === "create" ? state.categoryId : undefined;
    const draft = unsavedChanges(
        drafts.get(draftKey),
        taskFormValues(editing ?? undefined, newTaskCategoryId),
    );

    function handleCreate(values: CreateTaskBody) {
        createTask.mutate(values, {
            onSuccess: ({ task }) => {
                setDraft(NEW_TASK_DRAFT, null);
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
                    setDraft(task.id, null);
                    close();
                    toast("Changes saved");
                },
            },
        );
    }

    return (
        <aside
            className="task-panel"
            aria-labelledby="task-panel-title"
            onPointerDown={() => {
                pressedInside.current = true;
            }}
        >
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
                    draft={draft}
                    onDraftChange={(changes) => {
                        setDraft(editing.id, changes);
                    }}
                    markUnsaved
                    onCancel={discardAndClose}
                    extraAction={
                        <button
                            type="button"
                            className="button-danger"
                            onClick={() => {
                                discardAndClose();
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
                    draft={draft}
                    onDraftChange={(changes) => {
                        setDraft(NEW_TASK_DRAFT, changes);
                    }}
                    onCancel={discardAndClose}
                />
            )}
        </aside>
    );
}

export default TaskPanel;
