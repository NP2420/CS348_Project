import { useMemo, useState, type ReactNode } from "react";
import type { TaskDto } from "shared";

import { formatDue, isPastDue } from "../../lib/dates.js";
import { STATUS_LABELS } from "../../lib/task-labels.js";
import { nextSort, sortTasks, type Sort, type SortKey } from "../../lib/task-sort.js";
import Icon from "../ui/Icon.js";

type Column = {
    key: SortKey;
    label: string;
    className?: string;
};

const COLUMNS: Column[] = [
    { key: "title", label: "Title", className: "col-title" },
    { key: "category", label: "Category" },
    { key: "priority", label: "Priority", className: "col-center" },
    { key: "due", label: "Due" },
    { key: "estimate", label: "Est.", className: "col-num" },
    { key: "status", label: "Status" },
];

type TaskTableProps = {
    tasks: readonly TaskDto[];
    /** Buttons for each row (Tasks page). Omit for a read-only table (Report page). */
    renderActions?: (task: TaskDto) => ReactNode;
    /** Highlights the row currently being edited. */
    editingId?: string | null;
    showNotes?: boolean;
};

// The task table shared by the Tasks and Report pages. Click a column
// header to sort by it (ascending, descending, then back to the default order).
function TaskTable({ tasks, renderActions, editingId = null, showNotes = false }: TaskTableProps) {
    const [sort, setSort] = useState<Sort>(null);
    const sorted = useMemo(() => sortTasks(tasks, sort), [tasks, sort]);

    return (
        <div className="table-wrap">
            <table className="task-table">
                <thead>
                    <tr>
                        {COLUMNS.map((column) => {
                            const active = sort?.key === column.key;
                            const direction = active ? sort.direction : null;

                            return (
                                <th
                                    key={column.key}
                                    className={column.className}
                                    aria-sort={
                                        direction === "asc"
                                            ? "ascending"
                                            : direction === "desc"
                                              ? "descending"
                                              : "none"
                                    }
                                >
                                    <button
                                        type="button"
                                        className={`sort-button ${active ? "sort-active" : ""}`}
                                        onClick={() => {
                                            setSort((current) => nextSort(current, column.key));
                                        }}
                                    >
                                        {column.label}
                                        <Icon
                                            name={
                                                direction === "asc"
                                                    ? "chevronUp"
                                                    : direction === "desc"
                                                      ? "chevronDown"
                                                      : "sort"
                                            }
                                            size={12}
                                        />
                                    </button>
                                </th>
                            );
                        })}
                        {renderActions && (
                            <th className="col-actions">
                                <span className="visually-hidden">Actions</span>
                            </th>
                        )}
                    </tr>
                </thead>
                <tbody>
                    {sorted.map((task) => (
                        <tr
                            key={task.id}
                            className={[
                                task.status === "done" ? "row-done" : "",
                                editingId === task.id ? "row-editing" : "",
                            ].join(" ")}
                        >
                            <td className="col-title">
                                <div className="task-title">{task.title}</div>
                                {showNotes && task.notes && (
                                    <div className="task-notes">{task.notes}</div>
                                )}
                            </td>
                            <td data-label="Category">
                                {task.categoryName ? (
                                    <span className="category">
                                        <span
                                            className="category-dot"
                                            style={{ background: task.categoryColor ?? undefined }}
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
                                    task.status !== "done" && isPastDue(task.dueAt) ? "overdue" : ""
                                }
                            >
                                {formatDue(task.dueAt)}
                            </td>
                            <td data-label="Estimate" className="col-num">
                                {task.estMinutes === null ? "—" : `${String(task.estMinutes)} min`}
                            </td>
                            <td data-label="Status">
                                <span className={`status status-${task.status}`}>
                                    {STATUS_LABELS[task.status]}
                                </span>
                            </td>
                            {renderActions && (
                                <td className="col-actions">
                                    <div className="row-actions">{renderActions(task)}</div>
                                </td>
                            )}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

export default TaskTable;
