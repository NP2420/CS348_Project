import { useEffect, useEffectEvent, useMemo, useState } from "react";
import type { CreateTaskBody, TaskDto, TaskStatus } from "shared";

import CategorySelect from "../components/categories/CategorySelect.js";
import TaskForm from "../components/tasks/TaskForm.js";
import TaskTable from "../components/tasks/TaskTable.js";
import ConfirmDialog from "../components/ui/ConfirmDialog.js";
import Icon from "../components/ui/Icon.js";
import IconButton from "../components/ui/IconButton.js";
import { useToast } from "../components/ui/toast-context.js";
import { useCreateTask, useDeleteTask, useTasks, useUpdateTask } from "../hooks/tasks/useTasks.js";
import { STATUS_LABELS } from "../lib/task-labels.js";

type StatusFilter = TaskStatus | "all";

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
    { value: "all", label: "All" },
    ...Object.entries(STATUS_LABELS).map(([value, label]) => ({
        value: value as TaskStatus,
        label,
    })),
];

// The editable fields of an existing task, ready to send back in an update.
function editableFields(task: TaskDto): CreateTaskBody {
    return {
        title: task.title,
        notes: task.notes,
        categoryId: task.categoryId,
        priority: task.priority,
        estMinutes: task.estMinutes,
        dueAt: task.dueAt,
        status: task.status,
    };
}

// True when the user is typing somewhere, so keyboard shortcuts stay out of the way.
function isTyping(target: EventTarget | null): boolean {
    return (
        target instanceof HTMLElement &&
        (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
    );
}

// Requirement 1: create, edit and delete tasks.
function TasksPage() {
    const tasksQuery = useTasks();
    const createTask = useCreateTask();
    const updateTask = useUpdateTask();
    const deleteTask = useDeleteTask();
    const toast = useToast();

    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<TaskDto | null>(null);
    // Changing the key remounts the create form, which clears it after a save.
    const [createFormKey, setCreateFormKey] = useState(0);
    const [pendingDelete, setPendingDelete] = useState<TaskDto | null>(null);

    // Client-side narrowing of the list (the Report page does server-side filtering).
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
    const [categoryFilter, setCategoryFilter] = useState("");

    const allTasks = useMemo(() => tasksQuery.data?.tasks ?? [], [tasksQuery.data]);
    const visibleTasks = useMemo(() => {
        const needle = search.trim().toLowerCase();

        return allTasks.filter(
            (task) =>
                (statusFilter === "all" || task.status === statusFilter) &&
                (categoryFilter === "" || task.categoryId === categoryFilter) &&
                (needle === "" ||
                    task.title.toLowerCase().includes(needle) ||
                    (task.notes ?? "").toLowerCase().includes(needle)),
        );
    }, [allTasks, search, statusFilter, categoryFilter]);
    const filtersActive = search !== "" || statusFilter !== "all" || categoryFilter !== "";

    function openNewTask() {
        updateTask.reset();
        setEditing(null);
        setFormOpen(true);
    }

    function closeForm() {
        createTask.reset();
        updateTask.reset();
        setEditing(null);
        setFormOpen(false);
    }

    // Escape closes the form, like Cancel. useEffectEvent lets the listener below
    // call the latest closeForm without re-registering on every render.
    const closeFormOnEscape = useEffectEvent(() => {
        if (formOpen || editing !== null) {
            closeForm();
        }
    });

    // Keyboard shortcuts: "N" opens the new-task form (when not typing in a field),
    // Escape closes it. Both are ignored while the delete dialog is open.
    useEffect(() => {
        function onKeyDown(event: KeyboardEvent) {
            if (document.querySelector("dialog[open]") !== null) {
                return;
            }

            if (event.key === "Escape" && !event.defaultPrevented) {
                closeFormOnEscape();
                return;
            }

            if (
                event.key.toLowerCase() === "n" &&
                !event.ctrlKey &&
                !event.metaKey &&
                !event.altKey &&
                !isTyping(event.target)
            ) {
                event.preventDefault();
                setEditing(null);
                setFormOpen(true);
            }
        }

        window.addEventListener("keydown", onKeyDown);

        return () => {
            window.removeEventListener("keydown", onKeyDown);
        };
    }, []);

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
                    closeForm();
                    toast("Changes saved");
                },
            },
        );
    }

    function handleToggleDone(task: TaskDto) {
        const reopening = task.status === "done";

        updateTask.mutate(
            {
                id: task.id,
                input: {
                    ...editableFields(task),
                    status: reopening ? "todo" : "done",
                    version: task.version,
                },
            },
            {
                onSuccess: () => {
                    toast(reopening ? `Reopened "${task.title}"` : `Completed "${task.title}"`);
                },
                onError: (error) => {
                    toast(error.message, "error");
                },
            },
        );
    }

    function handleConfirmDelete() {
        const task = pendingDelete;
        setPendingDelete(null);

        if (!task) {
            return;
        }

        if (editing?.id === task.id) {
            closeForm();
        }

        deleteTask.mutate(task.id, {
            onSuccess: () => {
                toast(`Deleted "${task.title}"`);
            },
            onError: (error) => {
                toast(error.message, "error");
            },
        });
    }

    // The row whose button was just pressed, so only that row shows as busy.
    const busyId =
        updateTask.isPending && editing === null
            ? updateTask.variables.id
            : deleteTask.isPending
              ? deleteTask.variables
              : null;

    const showForm = formOpen || editing !== null;

    return (
        <div className="page">
            <div className="page-header page-header-row">
                <div>
                    <h1>Tasks</h1>
                    <p className="muted">Add, edit and delete your tasks.</p>
                </div>
                {!showForm && (
                    <button
                        type="button"
                        className="button-primary"
                        onClick={openNewTask}
                        title="New task (N)"
                    >
                        <Icon name="plus" />
                        New task
                    </button>
                )}
            </div>

            {showForm && (
                <section className="card">
                    <h2>{editing ? "Edit task" : "New task"}</h2>
                    {editing ? (
                        <TaskForm
                            key={editing.id}
                            initial={editing}
                            submitLabel="Save changes"
                            pendingLabel="Saving..."
                            isPending={updateTask.isPending}
                            error={updateTask.error}
                            onSubmit={(values) => {
                                handleUpdate(editing, values);
                            }}
                            onCancel={closeForm}
                        />
                    ) : (
                        <TaskForm
                            key={createFormKey}
                            submitLabel="Add task"
                            pendingLabel="Adding..."
                            isPending={createTask.isPending}
                            error={createTask.error}
                            onSubmit={handleCreate}
                            onCancel={closeForm}
                        />
                    )}
                </section>
            )}

            <section className="card">
                <div className="toolbar">
                    <label className="search">
                        <span className="visually-hidden">Search tasks</span>
                        <Icon name="search" />
                        <input
                            type="search"
                            value={search}
                            onChange={(event) => {
                                setSearch(event.target.value);
                            }}
                            placeholder="Search tasks"
                        />
                    </label>

                    <div className="segmented" role="group" aria-label="Filter by status">
                        {STATUS_FILTERS.map((option) => (
                            <button
                                key={option.value}
                                type="button"
                                aria-pressed={statusFilter === option.value}
                                onClick={() => {
                                    setStatusFilter(option.value);
                                }}
                            >
                                {option.label}
                            </button>
                        ))}
                    </div>

                    <label className="toolbar-select">
                        <span className="visually-hidden">Filter by category</span>
                        <CategorySelect
                            emptyLabel="All categories"
                            value={categoryFilter}
                            onChange={(event) => {
                                setCategoryFilter(event.target.value);
                            }}
                        />
                    </label>

                    <span className="muted toolbar-count">
                        {filtersActive
                            ? `${String(visibleTasks.length)} of ${String(allTasks.length)}`
                            : `${String(allTasks.length)} ${allTasks.length === 1 ? "task" : "tasks"}`}
                    </span>
                </div>

                {tasksQuery.isLoading && <p className="muted">Loading tasks...</p>}
                {tasksQuery.isError && (
                    <p className="form-errors" role="alert">
                        Could not load tasks: {tasksQuery.error.message}
                    </p>
                )}
                {tasksQuery.isSuccess && allTasks.length === 0 && (
                    <div className="empty">
                        <p>No tasks yet.</p>
                        <button type="button" className="button-primary" onClick={openNewTask}>
                            <Icon name="plus" />
                            Add your first task
                        </button>
                    </div>
                )}
                {allTasks.length > 0 && visibleTasks.length === 0 && (
                    <div className="empty">
                        <p>No tasks match these filters.</p>
                        <button
                            type="button"
                            onClick={() => {
                                setSearch("");
                                setStatusFilter("all");
                                setCategoryFilter("");
                            }}
                        >
                            Clear filters
                        </button>
                    </div>
                )}

                {visibleTasks.length > 0 && (
                    <TaskTable
                        tasks={visibleTasks}
                        editingId={editing?.id ?? null}
                        showNotes
                        renderActions={(task) => (
                            <>
                                <IconButton
                                    icon="pencil"
                                    label={`Edit "${task.title}"`}
                                    onClick={() => {
                                        updateTask.reset();
                                        setEditing(task);
                                        window.scrollTo({ top: 0, behavior: "smooth" });
                                    }}
                                />
                                <IconButton
                                    icon={task.status === "done" ? "undo" : "check"}
                                    tone={task.status === "done" ? "default" : "success"}
                                    label={
                                        task.status === "done"
                                            ? `Reopen "${task.title}"`
                                            : `Mark "${task.title}" done`
                                    }
                                    disabled={busyId === task.id}
                                    onClick={() => {
                                        handleToggleDone(task);
                                    }}
                                />
                                <IconButton
                                    icon="trash"
                                    tone="danger"
                                    label={`Delete "${task.title}"`}
                                    disabled={busyId === task.id}
                                    onClick={() => {
                                        setPendingDelete(task);
                                    }}
                                />
                            </>
                        )}
                    />
                )}
            </section>

            <ConfirmDialog
                open={pendingDelete !== null}
                title="Delete task?"
                message={
                    pendingDelete ? `"${pendingDelete.title}" will be permanently deleted.` : ""
                }
                confirmLabel="Delete"
                onConfirm={handleConfirmDelete}
                onCancel={() => {
                    setPendingDelete(null);
                }}
            />
        </div>
    );
}

export default TasksPage;
