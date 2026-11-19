import { useEffect, useMemo, useRef, useState } from "react";
import type { TaskStatus } from "shared";

import CategoriesPanel from "../components/categories/CategoriesPanel.js";
import Dropdown from "../components/ui/Dropdown.js";
import CategorySelect from "../components/categories/CategorySelect.js";
import DailyProgress from "../components/tasks/DailyProgress.js";
import { inOverlay, isTyping } from "../lib/keyboard.js";
import ShortcutsDialog from "../components/tasks/ShortcutsDialog.js";
import BulkActionBar from "../components/tasks/BulkActionBar.js";
import DoneCheckbox from "../components/tasks/DoneCheckbox.js";
import TaskPanel from "../components/tasks/TaskPanel.js";
import { NEW_TASK_DRAFT, useTaskDrafts } from "../components/tasks/task-drafts-context.js";
import { taskFormValues, unsavedChanges } from "../components/tasks/task-form-values.js";
import ColumnChecklist from "../components/tasks/ColumnChecklist.js";
import TaskTable from "../components/tasks/TaskTable.js";
import Icon from "../components/ui/Icon.js";
import UnsavedDot from "../components/tasks/UnsavedDot.js";
import ViewMenu from "../components/ui/ViewMenu.js";
import { useCategories } from "../hooks/categories/useCategories.js";
import { useTaskActions } from "../hooks/tasks/useTaskActions.js";
import { useTasks } from "../hooks/tasks/useTasks.js";
import { dailyProgress } from "../lib/daily-progress.js";
import { useColumnPrefs } from "../lib/column-prefs.js";
import { readPreference, writePreference } from "../lib/preferences.js";
import { GROUP_BY_OPTIONS, isGroupBy, type GroupBy } from "../lib/task-groups.js";
import { STATUS_LABELS } from "../lib/task-labels.js";
import "./TasksPage.css";

const GROUP_BY_KEY = "tasks-group-by";

// "open" is the tasks still to be done: to do and in progress, without the finished ones.
type StatusFilter = TaskStatus | "open" | "all";

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
    { value: "open", label: "Open" },
    { value: "all", label: "All" },
    ...Object.entries(STATUS_LABELS).map(([value, label]) => ({
        value: value as TaskStatus,
        label,
    })),
];

function matchesStatus(status: TaskStatus, filter: StatusFilter): boolean {
    if (filter === "all") {
        return true;
    }

    return filter === "open" ? status !== "done" : status === filter;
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
    const [columnPrefs, toggleColumn] = useColumnPrefs();

    // Client-side narrowing of the list (the Report page does server-side filtering).
    const [search, setSearch] = useState("");
    const searchInput = useRef<HTMLInputElement>(null);
    const [showShortcuts, setShowShortcuts] = useState(false);
    const [statusFilter, setStatusFilter] = useState<StatusFilter>("open");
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

    const activeCategory = categories.data?.categories.find((c) => c.id === categoryFilter);

    const allTasks = useMemo(() => tasksQuery.data?.tasks ?? [], [tasksQuery.data]);
    // Checking a task off would make it vanish from the "Open" list mid-click, and the
    // rows below would jump up. So every task that has shown up under the current filters
    // stays put until the filters change.
    const filterKey = `${statusFilter}|${categoryFilter}|${search}`;
    const [pinned, setPinned] = useState<{ key: string; ids: ReadonlySet<string> }>({
        key: filterKey,
        ids: new Set(),
    });
    const matching = allTasks.filter((task) => matchesStatus(task.status, statusFilter));
    const stayPut = useMemo(
        () => (pinned.key === filterKey ? pinned.ids : new Set<string>()),
        [pinned, filterKey],
    );

    if (pinned.key !== filterKey || matching.some((task) => !stayPut.has(task.id))) {
        setPinned({
            key: filterKey,
            ids: new Set([...stayPut, ...matching.map((task) => task.id)]),
        });
    }

    const visibleTasks = useMemo(() => {
        const needle = search.trim().toLowerCase();

        return allTasks.filter(
            (task) =>
                (matchesStatus(task.status, statusFilter) || stayPut.has(task.id)) &&
                (categoryFilter === "" || task.categoryId === categoryFilter) &&
                (needle === "" ||
                    task.title.toLowerCase().includes(needle) ||
                    (task.notes ?? "").toLowerCase().includes(needle)),
        );
    }, [allTasks, search, statusFilter, categoryFilter, stayPut]);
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
    const { drafts } = useTaskDrafts();
    const unsavedIds = useMemo(
        () =>
            new Set(
                allTasks
                    .filter((task) => unsavedChanges(drafts.get(task.id), taskFormValues(task)))
                    .map((task) => task.id),
            ),
        [allTasks, drafts],
    );
    const newTaskUnsaved =
        unsavedChanges(drafts.get(NEW_TASK_DRAFT), taskFormValues()) !== undefined;
    const showingCategories = panel?.mode === "categories";

    // Page-wide keys: N (new task), / (search) and ? (the shortcuts list). They are ignored
    // while typing in a field or when a dialog is open.
    useEffect(() => {
        function onKeyDown(event: KeyboardEvent) {
            if (
                event.ctrlKey ||
                event.metaKey ||
                event.altKey ||
                isTyping(event.target) ||
                inOverlay(event.target)
            ) {
                return;
            }

            if (event.key.toLowerCase() === "n") {
                event.preventDefault();
                setPanel({ mode: "create" });
            } else if (event.key === "/") {
                event.preventDefault();
                searchInput.current?.focus();
                searchInput.current?.select();
            } else if (event.key === "?") {
                event.preventDefault();
                setShowShortcuts(true);
            }
        }

        window.addEventListener("keydown", onKeyDown);

        return () => {
            window.removeEventListener("keydown", onKeyDown);
        };
    }, []);

    return (
        <div className={`page ${panelState || showingCategories ? "page-with-panel" : ""}`}>
            <h1 className="visually-hidden">Tasks</h1>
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
                        data-keeps-task-panel
                    >
                        <Icon name="plus" />
                        New task
                        {newTaskUnsaved && <UnsavedDot />}
                    </button>
                </div>
            </div>

            <section className="card">
                <div className="toolbar">
                    <label className="search">
                        <span className="visually-hidden">Search tasks</span>
                        <Icon name="search" />
                        <input
                            ref={searchInput}
                            type="search"
                            value={search}
                            onChange={(event) => {
                                setSearch(event.target.value);
                            }}
                            placeholder="Search tasks"
                            onKeyDown={(event) => {
                                // Escape leaves the box (a second one clears what's typed).
                                if (event.key === "Escape") {
                                    event.currentTarget.blur();
                                }
                            }}
                        />
                        <kbd className="search-hint" aria-hidden="true">
                            /
                        </kbd>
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

                    <ViewMenu
                        activeCount={(categoryFilter === "" ? 0 : 1) + (groupBy === "none" ? 0 : 1)}
                    >
                        <div className="view-field">
                            <span className="view-label" id="view-category-label">
                                Category
                            </span>
                            <CategorySelect
                                emptyLabel="All categories"
                                value={categoryFilter}
                                onChange={setChosenCategory}
                                ariaLabel="Category"
                            />
                        </div>
                        <div className="view-field">
                            <span className="view-label">Group by</span>
                            <Dropdown
                                value={groupBy}
                                ariaLabel="Group by"
                                options={GROUP_BY_OPTIONS}
                                onChange={(value) => {
                                    if (isGroupBy(value)) {
                                        setGroupBy(value);
                                        writePreference(GROUP_BY_KEY, value);
                                    }
                                }}
                            />
                        </div>
                        <ColumnChecklist
                            prefs={columnPrefs}
                            onToggle={toggleColumn}
                            unavailable={
                                groupBy === "category" || groupBy === "priority" ? groupBy : null
                            }
                        />
                    </ViewMenu>

                    {activeCategory && (
                        <button
                            type="button"
                            className="filter-chip"
                            onClick={() => {
                                setChosenCategory("");
                            }}
                            aria-label={`Remove category filter: ${activeCategory.name}`}
                        >
                            <span
                                className="category-dot"
                                style={{ background: activeCategory.color }}
                                aria-hidden="true"
                            />
                            {activeCategory.name}
                            <Icon name="x" size={12} />
                        </button>
                    )}
                    {groupBy !== "none" && (
                        <button
                            type="button"
                            className="filter-chip"
                            onClick={() => {
                                setGroupBy("none");
                                writePreference(GROUP_BY_KEY, "none");
                            }}
                            aria-label={`Stop grouping by ${groupBy}`}
                        >
                            Grouped by {groupBy}
                            <Icon name="x" size={12} />
                        </button>
                    )}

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
                            data-keeps-task-panel
                        >
                            <Icon name="plus" />
                            Add your first task
                        </button>
                    </div>
                )}
                {allTasks.length > 0 && visibleTasks.length === 0 && (
                    <div className="empty">
                        {statusFilter === "open" && search === "" && categoryFilter === "" ? (
                            <>
                                <p>All caught up. Nothing is left to do.</p>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setStatusFilter("all");
                                    }}
                                >
                                    Show finished tasks
                                </button>
                            </>
                        ) : (
                            <>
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
                            </>
                        )}
                    </div>
                )}

                {visibleTasks.length > 0 && (
                    <TaskTable
                        onToggleDone={actions.toggleDone}
                        onSelectionChange={() => {
                            // The side panel would sit between you and the rows you are selecting.
                            setPanel((current) => (current?.mode === "edit" ? null : current));
                        }}
                        renderBulkBar={(selected, clear) => (
                            <BulkActionBar tasks={selected} onClear={clear} />
                        )}
                        tasks={visibleTasks}
                        columnPrefs={columnPrefs}
                        selectedId={openTask?.id ?? null}
                        unsavedIds={unsavedIds}
                        showNotes
                        onCategoryClick={setChosenCategory}
                        groupBy={groupBy}
                        onOpen={(task) => {
                            setPanel({ mode: "edit", taskId: task.id });
                        }}
                        renderLeading={(task) => (
                            <DoneCheckbox
                                task={task}
                                disabled={actions.pendingIds.has(task.id)}
                                onToggleDone={actions.toggleDone}
                                onChangeStatus={actions.changeStatus}
                            />
                        )}
                    />
                )}
            </section>

            <div className="page-footer">
                <button
                    type="button"
                    className="link-button"
                    onClick={() => {
                        setShowShortcuts(true);
                    }}
                >
                    <kbd>?</kbd> Keyboard shortcuts
                </button>
            </div>

            {showShortcuts && (
                <ShortcutsDialog
                    onClose={() => {
                        setShowShortcuts(false);
                    }}
                />
            )}

            {showingCategories && (
                <CategoriesPanel
                    activeCategoryId={categoryFilter}
                    onClose={() => {
                        setPanel(null);
                    }}
                    onFilter={setChosenCategory}
                />
            )}

            <TaskPanel
                state={panelState}
                onClose={() => {
                    // Only the task panel: a click that closes it may also have opened the categories.
                    setPanel((current) => (current?.mode === "categories" ? current : null));
                }}
                onDelete={actions.remove}
            />
        </div>
    );
}

export default TasksPage;
