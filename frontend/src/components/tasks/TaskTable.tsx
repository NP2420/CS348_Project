import { useMemo, useState, type ReactNode } from "react";
import type { TaskDto } from "shared";

import { describeDue } from "../../lib/dates.js";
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

// The Due cell: a relative label ("Tomorrow", "2 days overdue"), with the full
// date as a tooltip. Sorting still uses the real date.
function DueCell({ task }: { task: TaskDto }) {
    const due = describeDue(task.dueAt, task.status === "done");

    return (
        <td data-label="Due" className={due.tone ? `due-${due.tone}` : undefined} title={due.title}>
            {due.label}
        </td>
    );
}

// A task's category: a colored dot and its name. With `onClick`, it is a button
// that shows only that category's tasks.
function CategoryLabel({
    task,
    onClick,
}: {
    task: TaskDto;
    onClick: ((categoryId: string) => void) | undefined;
}) {
    const label = (
        <span className="category">
            <span
                className="category-dot"
                style={{ background: task.categoryColor ?? undefined }}
            />
            {task.categoryName}
        </span>
    );

    if (!onClick || task.categoryId === null) {
        return label;
    }

    const categoryId = task.categoryId;

    return (
        <button
            type="button"
            className="category-button"
            title={`Show only ${task.categoryName ?? ""} tasks`}
            onClick={(event) => {
                // Don't also open the task.
                event.stopPropagation();
                onClick(categoryId);
            }}
        >
            {label}
        </button>
    );
}

type TaskTableProps = {
    tasks: readonly TaskDto[];
    /** A first column before the title (the Tasks page puts its done checkbox here). */
    renderLeading?: (task: TaskDto) => ReactNode;
    /** Called when a row is clicked. Omit for a read-only table. */
    onOpen?: (task: TaskDto) => void;
    /** Highlights the row whose task is open in the side panel. */
    selectedId?: string | null;
    showNotes?: boolean;
    /** When given, a task's category is a button that calls this (e.g. to filter the list). */
    onCategoryClick?: (categoryId: string) => void;
};

// True when the user has just selected text (e.g. to copy a title), so that a
// click-drag doesn't also open the task.
function hasTextSelection(): boolean {
    return (window.getSelection()?.toString() ?? "") !== "";
}

// The task table shared by the Tasks and Report pages. Click a column
// header to sort by it (ascending, descending, then back to the default order).
// When `onOpen` is given, clicking anywhere on a row opens that task; the title
// is also a real button, so keyboard and screen-reader users can open it too.
function TaskTable({
    tasks,
    renderLeading,
    onOpen,
    selectedId = null,
    showNotes = false,
    onCategoryClick,
}: TaskTableProps) {
    const [sort, setSort] = useState<Sort>(null);
    const sorted = useMemo(() => sortTasks(tasks, sort), [tasks, sort]);

    return (
        <div className="table-wrap">
            <table className="task-table">
                <thead>
                    <tr>
                        {renderLeading && (
                            <th className="col-leading">
                                <span className="visually-hidden">Done</span>
                            </th>
                        )}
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
                    </tr>
                </thead>
                <tbody>
                    {sorted.map((task) => (
                        <tr
                            key={task.id}
                            className={[
                                task.status === "done" ? "row-done" : "",
                                selectedId === task.id ? "row-selected" : "",
                                onOpen ? "row-clickable" : "",
                            ].join(" ")}
                            aria-selected={onOpen ? selectedId === task.id : undefined}
                            onClick={
                                onOpen
                                    ? () => {
                                          if (!hasTextSelection()) {
                                              onOpen(task);
                                          }
                                      }
                                    : undefined
                            }
                        >
                            {renderLeading && (
                                <td
                                    className="col-leading"
                                    // Clicks on the checkbox must not also open the task.
                                    onClick={(event) => {
                                        event.stopPropagation();
                                    }}
                                >
                                    {renderLeading(task)}
                                </td>
                            )}
                            <td className="col-title">
                                {onOpen ? (
                                    <button
                                        type="button"
                                        className="task-title task-title-button"
                                        onClick={(event) => {
                                            // Open here, and stop the row from opening it a second time.
                                            event.stopPropagation();
                                            onOpen(task);
                                        }}
                                    >
                                        {task.title}
                                    </button>
                                ) : (
                                    <div className="task-title">{task.title}</div>
                                )}
                                {showNotes && task.notes && (
                                    <div className="task-notes">{task.notes}</div>
                                )}
                            </td>
                            <td data-label="Category">
                                {task.categoryName ? (
                                    <CategoryLabel task={task} onClick={onCategoryClick} />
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
                            <DueCell task={task} />
                            <td data-label="Estimate" className="col-num">
                                {task.estMinutes === null ? "—" : `${String(task.estMinutes)} min`}
                            </td>
                            <td data-label="Status">
                                <span className={`status status-${task.status}`}>
                                    {STATUS_LABELS[task.status]}
                                </span>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

export default TaskTable;
