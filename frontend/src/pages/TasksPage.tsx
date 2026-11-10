import { useState } from "react";
import type { CreateTaskBody, TaskDto } from "shared";

import TaskForm from "../components/tasks/TaskForm.js";
import { useCreateTask, useDeleteTask, useTasks, useUpdateTask } from "../hooks/tasks/useTasks.js";
import { formatDue, isPastDue } from "../lib/dates.js";
import { STATUS_LABELS } from "../lib/task-labels.js";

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

// Requirement 1: create, edit and delete tasks.
function TasksPage() {
    const tasksQuery = useTasks();
    const createTask = useCreateTask();
    const updateTask = useUpdateTask();
    const deleteTask = useDeleteTask();

    const [editing, setEditing] = useState<TaskDto | null>(null);
    // Changing the key remounts the create form, which clears it after a save.
    const [createFormKey, setCreateFormKey] = useState(0);

    function handleCreate(values: CreateTaskBody) {
        createTask.mutate(values, {
            onSuccess: () => {
                setCreateFormKey((key) => key + 1);
            },
        });
    }

    function handleUpdate(task: TaskDto, values: CreateTaskBody) {
        updateTask.mutate(
            { id: task.id, input: { ...values, version: task.version } },
            {
                onSuccess: () => {
                    setEditing(null);
                },
            },
        );
    }

    function handleToggleDone(task: TaskDto) {
        updateTask.mutate({
            id: task.id,
            input: {
                ...editableFields(task),
                status: task.status === "done" ? "todo" : "done",
                version: task.version,
            },
        });
    }

    function handleDelete(task: TaskDto) {
        if (!window.confirm(`Delete "${task.title}"? This can't be undone.`)) {
            return;
        }

        if (editing?.id === task.id) {
            setEditing(null);
        }

        deleteTask.mutate(task.id);
    }

    const tasks = tasksQuery.data?.tasks ?? [];
    // Errors from the row buttons (mark done / delete), shown above the table.
    const rowError = editing === null ? updateTask.error : null;

    return (
        <div className="page">
            <div className="page-header">
                <h1>Tasks</h1>
                <p className="muted">Add, edit and delete your tasks.</p>
            </div>

            <section className="card">
                {editing ? (
                    <>
                        <h2>Edit task</h2>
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
                            onCancel={() => {
                                updateTask.reset();
                                setEditing(null);
                            }}
                        />
                    </>
                ) : (
                    <>
                        <h2>New task</h2>
                        <TaskForm
                            key={createFormKey}
                            submitLabel="Add task"
                            pendingLabel="Adding..."
                            isPending={createTask.isPending}
                            error={createTask.error}
                            onSubmit={handleCreate}
                        />
                    </>
                )}
            </section>

            <section className="card">
                <div className="card-header">
                    <h2>Your tasks</h2>
                    <span className="muted">
                        {tasks.length} {tasks.length === 1 ? "task" : "tasks"}
                    </span>
                </div>

                {rowError && (
                    <p className="form-errors" role="alert">
                        {rowError.message}
                    </p>
                )}
                {deleteTask.error && (
                    <p className="form-errors" role="alert">
                        {deleteTask.error.message}
                    </p>
                )}

                {tasksQuery.isLoading && <p className="muted">Loading tasks...</p>}
                {tasksQuery.isError && (
                    <p className="form-errors" role="alert">
                        Could not load tasks: {tasksQuery.error.message}
                    </p>
                )}
                {tasksQuery.isSuccess && tasks.length === 0 && (
                    <p className="muted">No tasks yet. Add one above.</p>
                )}

                {tasks.length > 0 && (
                    <div className="table-wrap">
                        <table className="task-table">
                            <thead>
                                <tr>
                                    <th className="col-title">Title</th>
                                    <th>Category</th>
                                    <th className="col-center">Priority</th>
                                    <th>Due</th>
                                    <th className="col-num">Est.</th>
                                    <th>Status</th>
                                    <th className="col-actions">
                                        <span className="visually-hidden">Actions</span>
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {tasks.map((task) => (
                                    <tr
                                        key={task.id}
                                        className={[
                                            task.status === "done" ? "row-done" : "",
                                            editing?.id === task.id ? "row-editing" : "",
                                        ].join(" ")}
                                    >
                                        <td className="col-title">
                                            <div className="task-title">{task.title}</div>
                                            {task.notes && (
                                                <div className="task-notes">{task.notes}</div>
                                            )}
                                        </td>
                                        <td data-label="Category">
                                            {task.categoryName ? (
                                                <span className="category">
                                                    <span
                                                        className="category-dot"
                                                        style={{
                                                            background:
                                                                task.categoryColor ?? undefined,
                                                        }}
                                                    />
                                                    {task.categoryName}
                                                </span>
                                            ) : (
                                                <span className="muted">None</span>
                                            )}
                                        </td>
                                        <td data-label="Priority" className="col-center">
                                            <span
                                                className={`priority priority-${String(task.priority)}`}
                                                title={`Priority ${String(task.priority)} of 5`}
                                            >
                                                {task.priority}
                                            </span>
                                        </td>
                                        <td
                                            data-label="Due"
                                            className={
                                                task.status !== "done" && isPastDue(task.dueAt)
                                                    ? "overdue"
                                                    : ""
                                            }
                                        >
                                            {formatDue(task.dueAt)}
                                        </td>
                                        <td data-label="Estimate" className="col-num">
                                            {task.estMinutes === null
                                                ? "—"
                                                : `${String(task.estMinutes)} min`}
                                        </td>
                                        <td data-label="Status">
                                            <span className={`status status-${task.status}`}>
                                                {STATUS_LABELS[task.status]}
                                            </span>
                                        </td>
                                        <td className="col-actions">
                                            <div className="row-actions">
                                                <button
                                                    type="button"
                                                    className="button-small"
                                                    onClick={() => {
                                                        updateTask.reset();
                                                        setEditing(task);
                                                        window.scrollTo({
                                                            top: 0,
                                                            behavior: "smooth",
                                                        });
                                                    }}
                                                >
                                                    Edit
                                                </button>
                                                <button
                                                    type="button"
                                                    className="button-small"
                                                    onClick={() => {
                                                        handleToggleDone(task);
                                                    }}
                                                    disabled={updateTask.isPending}
                                                >
                                                    {task.status === "done" ? "Reopen" : "Done"}
                                                </button>
                                                <button
                                                    type="button"
                                                    className="button-small button-danger"
                                                    onClick={() => {
                                                        handleDelete(task);
                                                    }}
                                                    disabled={deleteTask.isPending}
                                                >
                                                    Delete
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </div>
    );
}

export default TasksPage;
