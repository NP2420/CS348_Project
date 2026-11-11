import { useEffect, useMemo, useState } from "react";
import type { TaskStatus } from "shared";

import CategoriesPanel from "../components/categories/CategoriesPanel.js";
import CategorySelect from "../components/categories/CategorySelect.js";
import DailyProgress from "../components/tasks/DailyProgress.js";
import TaskPanel from "../components/tasks/TaskPanel.js";
import TaskTable from "../components/tasks/TaskTable.js";
import Icon from "../components/ui/Icon.js";
import { useCategories } from "../hooks/categories/useCategories.js";
import { useTaskActions } from "../hooks/tasks/useTaskActions.js";
import { useTasks } from "../hooks/tasks/useTasks.js";
import { dailyProgress } from "../lib/daily-progress.js";
import { readPreference, writePreference } from "../lib/preferences.js";
import { GROUP_BY_OPTIONS, isGroupBy, type GroupBy } from "../lib/task-groups.js";
import { STATUS_LABELS } from "../lib/task-labels.js";

const GROUP_BY_KEY = "tasks-group-by";

type StatusFilter = TaskStatus | "all";

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
    { value: "all", label: "All" },
    ...Object.entries(STATUS_LABELS).map(([value, label]) => ({
        value: value as TaskStatus,
        label,
    })),
];

// True when the user is typing somewhere, so keyboard shortcuts stay out of the way.
function isTyping(target: EventTarget | null): boolean {
    return (
        target instanceof HTMLElement &&
        (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
    );
}

// What the side panel shows: nothing, the new-task form, one task (by id, so it
// always shows that task's latest saved data), or the category manager.
type Panel =
    | { mode: "create"; categoryId?: string }
    | { mode: "edit"; taskId: string }
    | { mode: "categories" }
    | null;

// Requirement 1: create, edit and delete tasks.
function TasksPage() {
    const tasksQuery = useTasks();
    const actions = useTaskActions();

    const [panel, setPanel] = useState<Panel>(null);

    // Client-side narrowing of the list (the Report page does server-side filtering).
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
    const [chosenCategory, setChosenCategory] = useState("");
    // How the list is split into sections; remembered between visits.
    const [groupBy, setGroupBy] = useState<GroupBy>(() =>
        readPreference(GROUP_BY_KEY, "none", isGroupBy),
    );
    const categories = useCategories();
    // If the chosen category was deleted, fall back to "all" instead of showing nothing.
    const categoryFilter = categories.data?.categories.some((c) => c.id === chosenCategory)
        ? chosenCategory
        : "";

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

    // The task open in the panel, as currently saved (undefined once it's deleted).
    const openTask =
        panel?.mode === "edit" ? allTasks.find((task) => task.id === panel.taskId) : undefined;
    const panelState =
        panel?.mode === "create"
            ? ({ mode: "create", categoryId: panel.categoryId } as const)
            : openTask
              ? ({ mode: "edit", task: openTask } as const)
              : null;
    const progress = useMemo(() => dailyProgress(allTasks), [allTasks]);
    const showingCategories = panel?.mode === "categories";

    // "N" opens the new-task panel (when not typing in a field or a dialog is open).
    useEffect(() => {
        function onKeyDown(event: KeyboardEvent) {
            if (
                event.key.toLowerCase() === "n" &&
                !event.ctrlKey &&
                !event.metaKey &&
                !event.altKey &&
                !isTyping(event.target) &&
                document.querySelector("dialog[open]") === null
            ) {
                event.preventDefault();
                setPanel({ mode: "create" });
            }
        }

        window.addEventListener("keydown", onKeyDown);

        return () => {
            window.removeEventListener("keydown", onKeyDown);
        };
    }, []);

    return (
        <div className={`page ${panelState || showingCategories ? "page-with-panel" : ""}`}>
            <div className="page-actions-bar">
                <DailyProgress progress={progress} />
                <div className="page-header-actions">
                    <button
                        type="button"
                        onClick={() => {
                            setPanel({ mode: "categories" });
                        }}
                    >
                        Categories
                        {categories.data && (
                            <span className="count-badge">{categories.data.categories.length}</span>
                        )}
                    </button>
                    <button
                        type="button"
                        className="button-primary"
                        onClick={() => {
                            setPanel({ mode: "create" });
                        }}
                        title="New task (N)"
                    >
                        <Icon name="plus" />
                        New task
                    </button>
                </div>
            </div>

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
                                setChosenCategory(event.target.value);
                            }}
                        />
                    </label>

                    <label className="toolbar-select">
                        <span className="visually-hidden">Group tasks</span>
                        <select
                            value={groupBy}
                            onChange={(event) => {
                                const value = event.target.value;

                                if (isGroupBy(value)) {
                                    setGroupBy(value);
                                    writePreference(GROUP_BY_KEY, value);
                                }
                            }}
                        >
                            {GROUP_BY_OPTIONS.map((option) => (
                                <option key={option.value} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>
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
                        <button
                            type="button"
                            className="button-primary"
                            onClick={() => {
                                setPanel({ mode: "create" });
                            }}
                        >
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
                                setChosenCategory("");
                            }}
                        >
                            Clear filters
                        </button>
                    </div>
                )}

                {visibleTasks.length > 0 && (
                    <TaskTable
                        tasks={visibleTasks}
                        selectedId={openTask?.id ?? null}
                        showNotes
                        onCategoryClick={setChosenCategory}
                        groupBy={groupBy}
                        onOpen={(task) => {
                            setPanel({ mode: "edit", taskId: task.id });
                        }}
                        renderLeading={(task) => (
                            <input
                                type="checkbox"
                                className="done-checkbox"
                                checked={task.status === "done"}
                                disabled={actions.pendingIds.has(task.id)}
                                aria-label={
                                    task.status === "done"
                                        ? `Reopen "${task.title}"`
                                        : `Mark "${task.title}" done`
                                }
                                title={task.status === "done" ? "Reopen" : "Mark done"}
                                onChange={() => {
                                    actions.toggleDone(task);
                                }}
                            />
                        )}
                    />
                )}
            </section>

            {showingCategories && (
                <CategoriesPanel
                    activeCategoryId={categoryFilter}
                    onClose={() => {
                        setPanel(null);
                    }}
                    onFilter={setChosenCategory}
                    onAddTask={(categoryId) => {
                        setPanel({ mode: "create", categoryId });
                    }}
                />
            )}

            <TaskPanel
                state={panelState}
                onClose={() => {
                    setPanel(null);
                }}
                onDelete={actions.remove}
            />
        </div>
    );
}

export default TasksPage;
