import {
    useEffect,
    useEffectEvent,
    useMemo,
    useState,
    type MouseEvent,
    type ReactNode,
} from "react";
import type { TaskDto } from "shared";

import {
    DEFAULT_COLUMN_PREFS,
    isOptionalColumn,
    type ColumnPrefs,
} from "../../lib/column-prefs.js";
import { inOverlay, isTyping, onControl } from "../../lib/keyboard.js";
import { describeDue } from "../../lib/dates.js";
import { STATUS_LABELS } from "../../lib/task-labels.js";
import { groupTasks, type GroupBy, type TaskGroup } from "../../lib/task-groups.js";
import { nextSort, sortTasks, type Sort, type SortKey } from "../../lib/task-sort.js";
import Icon from "../ui/Icon.js";
import UnsavedDot from "./UnsavedDot.js";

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
];

// Shown only when the table has no status box in front of the title.
const STATUS_COLUMN: Column = { key: "status", label: "Status" };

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
                // With a modifier held this is a selection click on the row, not a filter.
                if (event.shiftKey || event.ctrlKey || event.metaKey) {
                    return;
                }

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
    /** Tasks with unsaved edits in the side panel, marked with a dot. */
    unsavedIds?: ReadonlySet<string>;
    showNotes?: boolean;
    /** When given, a task's category is a button that calls this (e.g. to filter the list). */
    onCategoryClick?: (categoryId: string) => void;
    /** Split the rows into sections. The column the sections are by is hidden. */
    groupBy?: GroupBy;
    /**
     * When given, rows can be selected (Ctrl/Cmd+click, Shift+click for a range,
     * Ctrl/Cmd+A for all), and this renders the bar shown while any are selected.
     */
    renderBulkBar?: (selected: readonly TaskDto[], clear: () => void) => ReactNode;
    /** Called when a click changes the selection, e.g. to close the edit panel. */
    onSelectionChange?: () => void;
    /** Lets the Space key complete (or reopen) the highlighted task. */
    onToggleDone?: (task: TaskDto) => void;
    /** Which optional columns to show (the page owns the choice and the Columns button). */
    columnPrefs?: ColumnPrefs;
};

type GroupRowsProps = {
    group: TaskGroup;
    columnCount: number;
    collapsed: boolean;
    onToggle: () => void;
    renderRow: (task: TaskDto) => ReactNode;
};

// One section of a grouped table: a header row (name, task count, fold arrow)
// followed by the group's task rows, unless the group is folded away.
function GroupRows({ group, columnCount, collapsed, onToggle, renderRow }: GroupRowsProps) {
    return (
        <>
            <tr className="group-row">
                <td colSpan={columnCount}>
                    <button
                        type="button"
                        className="group-toggle"
                        aria-expanded={!collapsed}
                        onClick={onToggle}
                    >
                        <Icon name={collapsed ? "chevronRight" : "chevronDown"} size={14} />
                        {group.color && (
                            <span className="category-dot" style={{ background: group.color }} />
                        )}
                        <span className="group-name">{group.label}</span>
                        <span className="muted group-count">{group.tasks.length}</span>
                    </button>
                </td>
            </tr>
            {!collapsed && group.tasks.map(renderRow)}
        </>
    );
}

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
    unsavedIds,
    showNotes = false,
    onCategoryClick,
    groupBy = "none",
    renderBulkBar,
    onSelectionChange,
    onToggleDone,
    columnPrefs = DEFAULT_COLUMN_PREFS,
}: TaskTableProps) {
    const [sort, setSort] = useState<Sort>({ key: "due", direction: "asc" });
    const sorted = useMemo(() => sortTasks(tasks, sort), [tasks, sort]);
    // Grouping happens after sorting, so the chosen sort order applies inside each group.
    const groups = useMemo(
        () => (groupBy === "none" ? null : groupTasks(sorted, groupBy)),
        [sorted, groupBy],
    );
    // Which groups the user has folded away.
    const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(new Set());
    // The column a grouping is by would repeat the group's name on every row.
    const hidden: SortKey | null =
        groupBy === "category" || groupBy === "priority" || groupBy === "status" ? groupBy : null;
    // With a status box in front of each title the Status column would repeat it.
    const columns = (renderLeading ? COLUMNS : [...COLUMNS, STATUS_COLUMN]).filter(
        (column) =>
            column.key !== hidden && (!isOptionalColumn(column.key) || columnPrefs[column.key]),
    );
    const showEstimate = columnPrefs.estimate;
    const columnCount = columns.length + (renderLeading ? 1 : 0);

    function toggleGroup(key: string) {
        setCollapsed((current) => {
            const next = new Set(current);

            if (!next.delete(key)) {
                next.add(key);
            }

            return next;
        });
    }

    // Row selection. The order matters for Shift+click, so it follows what's on
    // screen: sorted, grouped, and without the rows of folded groups.
    const selectable = renderBulkBar !== undefined;
    const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(new Set());
    const [anchorId, setAnchorId] = useState<string | null>(null);
    const visibleTasks = useMemo(
        () =>
            groups
                ? groups.flatMap((group) => (collapsed.has(group.key) ? [] : group.tasks))
                : sorted,
        [groups, collapsed, sorted],
    );
    // Tasks that were deleted or filtered away drop out of the selection by themselves.
    const selected = useMemo(
        () => tasks.filter((task) => selectedIds.has(task.id)),
        [tasks, selectedIds],
    );

    function clearSelection() {
        setSelectedIds(new Set());
        setAnchorId(null);
    }

    // The keyboard cursor: J and K move it, and Enter, Space and X act on it. A
    // click moves it too, but only shows it once the keyboard takes over.
    const [cursorId, setCursorId] = useState<string | null>(null);
    const [cursorShown, setCursorShown] = useState(false);

    const onShortcut = useEffectEvent((event: KeyboardEvent) => {
        if (
            event.ctrlKey ||
            event.metaKey ||
            event.altKey ||
            isTyping(event.target) ||
            inOverlay(event.target)
        ) {
            return;
        }

        const index = visibleTasks.findIndex((item) => item.id === cursorId);
        const current = index === -1 || !cursorShown ? undefined : visibleTasks[index];
        const key = event.key.toLowerCase();

        if (key === "j" || key === "k") {
            event.preventDefault();
            const last = visibleTasks.length - 1;
            const next =
                index === -1 ? 0 : key === "j" ? Math.min(index + 1, last) : Math.max(index - 1, 0);
            setCursorId(visibleTasks[next]?.id ?? null);
            setCursorShown(true);
        } else if (key === "escape") {
            if (cursorShown && selected.length === 0 && !event.defaultPrevented) {
                setCursorShown(false);
            }
        } else if (current && !onControl(event.target)) {
            if (key === "enter" && onOpen) {
                event.preventDefault();
                onOpen(current);
            } else if (key === " " && onToggleDone) {
                event.preventDefault();
                onToggleDone(current);
            } else if (key === "x" && selectable) {
                event.preventDefault();
                onSelectionChange?.();
                setSelectedIds((existing) => {
                    const next = new Set(existing);

                    if (!next.delete(current.id)) {
                        next.add(current.id);
                    }

                    return next;
                });
                setAnchorId(current.id);
            }
        }
    });

    useEffect(() => {
        window.addEventListener("keydown", onShortcut);

        return () => {
            window.removeEventListener("keydown", onShortcut);
        };
    }, []);

    // Keep the cursor row on screen as it moves.
    useEffect(() => {
        if (cursorShown && cursorId !== null) {
            document
                .querySelector(`[data-task-id="${cursorId}"]`)
                ?.scrollIntoView({ block: "nearest" });
        }
    }, [cursorId, cursorShown]);

    // A click anywhere outside the table, the bulk bar, its menus and the toasts
    // (which carry the Undo) ends the selection.
    const hasSelection = selected.length > 0;

    useEffect(() => {
        if (!hasSelection) {
            return;
        }

        function onClick(event: globalThis.MouseEvent) {
            if (
                event.target instanceof Element &&
                !event.target.closest(".table-wrap, .bulk-bar, .dropdown-menu, .toasts")
            ) {
                setSelectedIds(new Set());
                setAnchorId(null);
            }
        }

        window.addEventListener("click", onClick);

        return () => {
            window.removeEventListener("click", onClick);
        };
    }, [hasSelection]);

    // Ctrl/Cmd+A selects every task on screen (unless you're typing somewhere).
    useEffect(() => {
        if (!selectable) {
            return;
        }

        function onKeyDown(event: KeyboardEvent) {
            if (
                (event.ctrlKey || event.metaKey) &&
                event.key.toLowerCase() === "a" &&
                !isTyping(event.target)
            ) {
                event.preventDefault();
                setSelectedIds(new Set(visibleTasks.map((task) => task.id)));
            }
        }

        window.addEventListener("keydown", onKeyDown);

        return () => {
            window.removeEventListener("keydown", onKeyDown);
        };
    }, [selectable, visibleTasks]);

    // What a click on a row does, like in a mail app or file manager:
    // - Ctrl/Cmd+click adds the row to the selection, or takes it out.
    // - Shift+click selects everything from the last clicked row to this one
    //   (Ctrl/Cmd+Shift+click adds that range to what is already selected).
    // - A plain click drops the selection and opens the task.
    function activate(event: MouseEvent, task: TaskDto) {
        setCursorId(task.id);
        setCursorShown(false);

        if (!selectable) {
            if (!hasTextSelection()) {
                onOpen?.(task);
            }

            return;
        }

        if (event.shiftKey || event.ctrlKey || event.metaKey) {
            onSelectionChange?.();
        }

        if (event.shiftKey) {
            const from = visibleTasks.findIndex((item) => item.id === anchorId);
            const to = visibleTasks.findIndex((item) => item.id === task.id);

            if (from === -1) {
                // Nothing to measure from yet: start here.
                setSelectedIds(new Set([task.id]));
                setAnchorId(task.id);
            } else {
                const range = visibleTasks
                    .slice(Math.min(from, to), Math.max(from, to) + 1)
                    .map((item) => item.id);
                const keep = event.ctrlKey || event.metaKey ? selectedIds : new Set<string>();
                // The anchor stays where it is, so the range can be adjusted by shift-clicking again.
                setSelectedIds(new Set([...keep, ...range]));
            }

            return;
        }

        if (event.ctrlKey || event.metaKey) {
            setSelectedIds((current) => {
                const next = new Set(current);

                if (!next.delete(task.id)) {
                    next.add(task.id);
                }

                return next;
            });
            setAnchorId(task.id);

            return;
        }

        setSelectedIds(new Set());
        setAnchorId(task.id);

        if (!hasTextSelection()) {
            onOpen?.(task);
        }
    }

    function renderRow(task: TaskDto) {
        return (
            <tr
                key={task.id}
                data-task-id={task.id}
                className={[
                    task.status === "done" ? "row-done" : "",
                    task.status === "in_progress" ? "row-progress" : "",
                    selectedId === task.id ? "row-selected" : "",
                    onOpen ? "row-clickable" : "",
                    selectedIds.has(task.id) ? "row-checked" : "",
                    cursorShown && cursorId === task.id ? "row-cursor" : "",
                ].join(" ")}
                aria-selected={onOpen ? selectedId === task.id : undefined}
                // Holding Ctrl/Cmd/Shift while clicking would also select text.
                onMouseDown={
                    selectable
                        ? (event) => {
                              if (event.shiftKey || event.ctrlKey || event.metaKey) {
                                  event.preventDefault();
                              }
                          }
                        : undefined
                }
                onClick={
                    onOpen || selectable
                        ? (event) => {
                              activate(event, task);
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
                                // Handle it here, and stop the row from doing it a second time.
                                event.stopPropagation();
                                activate(event, task);
                            }}
                        >
                            {task.title}
                        </button>
                    ) : (
                        <div className="task-title">{task.title}</div>
                    )}
                    {unsavedIds?.has(task.id) && <UnsavedDot />}
                    {showNotes && task.notes && <div className="task-notes">{task.notes}</div>}
                </td>
                {hidden !== "category" && columnPrefs.category && (
                    <td data-label="Category">
                        {task.categoryName ? (
                            <CategoryLabel task={task} onClick={onCategoryClick} />
                        ) : (
                            <span className="muted">None</span>
                        )}
                    </td>
                )}
                {hidden !== "priority" && columnPrefs.priority && (
                    <td data-label="Priority" className="col-center">
                        <span
                            className={`priority priority-${String(task.priority)}`}
                            title={`Priority ${String(task.priority)} of 5`}
                        >
                            {task.priority}
                        </span>
                    </td>
                )}
                {columnPrefs.due && <DueCell task={task} />}
                {showEstimate && (
                    <td data-label="Estimate" className="col-num">
                        {task.estMinutes === null ? "—" : `${String(task.estMinutes)} min`}
                    </td>
                )}
                {!renderLeading && hidden !== "status" && (
                    <td data-label="Status">
                        <span className={`status status-${task.status}`}>
                            {STATUS_LABELS[task.status]}
                        </span>
                    </td>
                )}
            </tr>
        );
    }

    return (
        <>
            <div className="table-wrap">
                <table className="task-table">
                    <thead>
                        <tr>
                            {renderLeading && (
                                <th
                                    className="col-leading"
                                    aria-sort={
                                        sort?.key === "status"
                                            ? sort.direction === "asc"
                                                ? "ascending"
                                                : "descending"
                                            : "none"
                                    }
                                >
                                    <button
                                        type="button"
                                        className={`sort-button ${sort?.key === "status" ? "sort-active" : ""}`}
                                        title="Sort by status"
                                        aria-label="Sort by status"
                                        onClick={() => {
                                            setSort((current) => nextSort(current, "status"));
                                        }}
                                    >
                                        <Icon
                                            name={
                                                sort?.key === "status"
                                                    ? sort.direction === "asc"
                                                        ? "chevronUp"
                                                        : "chevronDown"
                                                    : "sort"
                                            }
                                            size={12}
                                        />
                                    </button>
                                </th>
                            )}
                            {columns.map((column) => {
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
                                        <div>
                                            <button
                                                type="button"
                                                className={`sort-button ${active ? "sort-active" : ""}`}
                                                onClick={() => {
                                                    setSort((current) =>
                                                        nextSort(current, column.key),
                                                    );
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
                                        </div>
                                    </th>
                                );
                            })}
                        </tr>
                    </thead>
                    <tbody>
                        {groups
                            ? groups.map((group) => (
                                  <GroupRows
                                      key={group.key}
                                      group={group}
                                      columnCount={columnCount}
                                      collapsed={collapsed.has(group.key)}
                                      onToggle={() => {
                                          toggleGroup(group.key);
                                      }}
                                      renderRow={renderRow}
                                  />
                              ))
                            : sorted.map(renderRow)}
                    </tbody>
                </table>
            </div>
            {renderBulkBar && selected.length > 0 && renderBulkBar(selected, clearSelection)}
        </>
    );
}

export default TaskTable;
