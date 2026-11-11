import { useEffect, useEffectEvent, useState } from "react";
import { updateCategoryBody, type CategoryDto } from "shared";

import { useCategories } from "../../hooks/categories/useCategories.js";
import {
    useDeleteCategory,
    useUpdateCategory,
} from "../../hooks/categories/useManageCategories.js";
import { useTasks } from "../../hooks/tasks/useTasks.js";
import { describeDue, isPastDue } from "../../lib/dates.js";
import Icon from "../ui/Icon.js";
import NewCategoryForm from "./NewCategoryForm.js";
import { useToast } from "../ui/toast-context.js";

type CategoriesPanelProps = {
    onClose: () => void;
    /** The category the task list is currently filtered to, if any. */
    activeCategoryId: string;
    /** Filter the task list to a category ("" clears the filter). */
    onFilter: (categoryId: string) => void;
    /** Start a new task in a category. */
    onAddTask: (categoryId: string) => void;
};

// What the panel shows about each category's tasks, worked out from the task list.
type CategoryStats = {
    total: number;
    open: number;
    overdue: number;
    /** The earliest due date among open tasks that aren't overdue yet. */
    nextDue: string | null;
};

const NO_TASKS: CategoryStats = { total: 0, open: 0, overdue: 0, nextDue: null };

// "4 open · 1 overdue · next due Tomorrow", or "No open tasks".
function describeStats(stats: CategoryStats): string {
    if (stats.open === 0) {
        return "No open tasks";
    }

    const parts = [`${String(stats.open)} open`];

    if (stats.overdue > 0) {
        parts.push(`${String(stats.overdue)} overdue`);
    }

    if (stats.nextDue !== null) {
        // "Tomorrow" and "In 2 days" read better mid-sentence in lowercase; dates stay as they are.
        const label = describeDue(stats.nextDue, false).label;
        const relative = /^(Today|Tomorrow|In )/.test(label);

        parts.push(`next due ${relative ? label.charAt(0).toLowerCase() + label.slice(1) : label}`);
    }

    return parts.join(" · ");
}

// What one row is doing: just showing, being renamed/recolored, or asking
// before it deletes.
type RowMode = "view" | "edit" | "confirm-delete";

type CategoryRowProps = {
    category: CategoryDto;
    stats: CategoryStats;
    active: boolean;
    onFilter: (categoryId: string) => void;
    onAddTask: (categoryId: string) => void;
};

function CategoryRow({ category, stats, active, onFilter, onAddTask }: CategoryRowProps) {
    const taskCount = stats.total;
    const [mode, setMode] = useState<RowMode>("view");
    const [name, setName] = useState(category.name);
    const [color, setColor] = useState(category.color);
    const [message, setMessage] = useState<string | null>(null);
    const update = useUpdateCategory();
    const remove = useDeleteCategory();
    const toast = useToast();

    function startEdit() {
        setName(category.name);
        setColor(category.color);
        setMessage(null);
        setMode("edit");
    }

    function backToView() {
        setMessage(null);
        setMode("view");
    }

    function save() {
        const parsed = updateCategoryBody.safeParse({ name, color });

        if (!parsed.success) {
            setMessage(parsed.error.issues[0]?.message ?? "Invalid category");
            return;
        }

        update.mutate(
            { id: category.id, input: parsed.data },
            {
                onSuccess: backToView,
                onError: (error) => {
                    setMessage(error.message);
                },
            },
        );
    }

    function confirmDelete() {
        remove.mutate(category.id, {
            onSuccess: () => {
                toast(`Deleted "${category.name}"`);
            },
            onError: (error) => {
                setMessage(error.message);
                setMode("view");
            },
        });
    }

    if (mode === "edit") {
        return (
            <li className="category-row category-row-editing">
                <input
                    type="text"
                    value={name}
                    maxLength={50}
                    aria-label={`Name of ${category.name}`}
                    autoFocus
                    onChange={(event) => {
                        setName(event.target.value);
                    }}
                    onKeyDown={(event) => {
                        if (event.key === "Enter") {
                            event.preventDefault();
                            save();
                        } else if (event.key === "Escape") {
                            event.preventDefault();
                            event.stopPropagation();
                            backToView();
                        }
                    }}
                />
                <input
                    type="color"
                    value={color}
                    aria-label={`Color of ${category.name}`}
                    onChange={(event) => {
                        setColor(event.target.value.toUpperCase());
                    }}
                />
                <button
                    type="button"
                    className="button-primary"
                    onClick={save}
                    disabled={update.isPending}
                >
                    {update.isPending ? "Saving..." : "Save"}
                </button>
                <button type="button" onClick={backToView}>
                    Cancel
                </button>
                {message !== null && <span role="alert">{message}</span>}
            </li>
        );
    }

    if (mode === "confirm-delete") {
        return (
            <li className="category-row category-row-confirm">
                <p>
                    Delete <strong>{category.name}</strong>?{" "}
                    {taskCount === 0
                        ? "No tasks use it."
                        : `${String(taskCount)} ${taskCount === 1 ? "task" : "tasks"} will keep existing and become uncategorized.`}
                </p>
                <button
                    type="button"
                    className="button-danger"
                    onClick={confirmDelete}
                    disabled={remove.isPending}
                >
                    {remove.isPending ? "Deleting..." : "Delete"}
                </button>
                <button type="button" onClick={backToView} disabled={remove.isPending}>
                    Cancel
                </button>
            </li>
        );
    }

    return (
        <li className={`category-row ${active ? "category-row-active" : ""}`}>
            <button
                type="button"
                className="category-main"
                aria-pressed={active}
                title={active ? "Showing these tasks. Click to show all." : "Show only these tasks"}
                onClick={() => {
                    onFilter(active ? "" : category.id);
                }}
            >
                <span
                    className="category-swatch"
                    style={{ background: category.color }}
                    aria-hidden
                />
                <span className="category-text">
                    <span className="category-name">{category.name}</span>
                    <span className="muted category-stats">{describeStats(stats)}</span>
                </span>
            </button>
            <span className="category-actions">
                <button
                    type="button"
                    className="icon-button"
                    aria-label={`Add a task to ${category.name}`}
                    title="Add a task here"
                    onClick={() => {
                        onAddTask(category.id);
                    }}
                >
                    <Icon name="plus" />
                </button>
                <button
                    type="button"
                    className="icon-button"
                    aria-label={`Edit ${category.name}`}
                    title="Rename or recolor"
                    onClick={startEdit}
                >
                    <Icon name="pencil" />
                </button>
                <button
                    type="button"
                    className="icon-button icon-button-danger"
                    aria-label={`Delete ${category.name}`}
                    title="Delete"
                    onClick={() => {
                        setMessage(null);
                        setMode("confirm-delete");
                    }}
                >
                    <Icon name="trash" />
                </button>
            </span>
            {message !== null && <span role="alert">{message}</span>}
        </li>
    );
}

// A side panel for the user's categories. It is the only place categories are
// added, renamed, recolored or deleted. It also shows where the work is (open and
// overdue tasks per category), filters the task list to a category when clicked,
// and starts a new task in one. Everything shown is worked out from the
// already-loaded task list, so it is always in step with the table.
function CategoriesPanel({ onClose, activeCategoryId, onFilter, onAddTask }: CategoriesPanelProps) {
    const categories = useCategories();
    const tasks = useTasks();
    const toast = useToast();
    const [adding, setAdding] = useState(false);

    const closeOnEscape = useEffectEvent(onClose);

    useEffect(() => {
        function onKeyDown(event: KeyboardEvent) {
            if (event.key === "Escape" && !event.defaultPrevented) {
                closeOnEscape();
            }
        }

        window.addEventListener("keydown", onKeyDown);

        return () => {
            window.removeEventListener("keydown", onKeyDown);
        };
    }, []);

    const stats = new Map<string, CategoryStats>();

    for (const task of tasks.data?.tasks ?? []) {
        if (task.categoryId === null) {
            continue;
        }

        const entry = { ...(stats.get(task.categoryId) ?? NO_TASKS) };
        entry.total += 1;

        if (task.status !== "done") {
            entry.open += 1;

            if (isPastDue(task.dueAt)) {
                entry.overdue += 1;
            } else if (
                task.dueAt !== null &&
                (entry.nextDue === null || task.dueAt < entry.nextDue)
            ) {
                entry.nextDue = task.dueAt;
            }
        }

        stats.set(task.categoryId, entry);
    }

    return (
        <aside className="task-panel" aria-labelledby="categories-panel-title">
            <div className="panel-title-row">
                <h2 id="categories-panel-title">Categories</h2>
                {!adding && (
                    <button
                        type="button"
                        onClick={() => {
                            setAdding(true);
                        }}
                    >
                        <Icon name="plus" />
                        New category
                    </button>
                )}
            </div>

            {adding && (
                <NewCategoryForm
                    onCreated={(created) => {
                        setAdding(false);
                        toast(`Added "${created.name}"`);
                    }}
                    onCancel={() => {
                        setAdding(false);
                    }}
                />
            )}

            {categories.isLoading && <p className="muted">Loading categories...</p>}
            {categories.isError && <p role="alert">Could not load categories.</p>}
            {categories.isSuccess && categories.data.categories.length === 0 && !adding && (
                <p className="muted">
                    No categories yet. Add one to group your tasks, then pick it when you create or
                    edit a task.
                </p>
            )}

            <ul className="category-list">
                {categories.data?.categories.map((category) => (
                    <CategoryRow
                        key={category.id}
                        category={category}
                        stats={stats.get(category.id) ?? NO_TASKS}
                        active={activeCategoryId === category.id}
                        onFilter={onFilter}
                        onAddTask={onAddTask}
                    />
                ))}
            </ul>

            <div className="form-actions">
                <button type="button" onClick={onClose}>
                    Done
                </button>
            </div>
        </aside>
    );
}

export default CategoriesPanel;
