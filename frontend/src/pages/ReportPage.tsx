import { useId, useState } from "react";
import { taskReportQuery, type TaskReportQuery, type TaskStatus } from "shared";

import Dropdown from "../components/ui/Dropdown.js";
import CategorySelect from "../components/categories/CategorySelect.js";
import TaskCalendar from "../components/reports/TaskCalendar.js";
import BulkActionBar from "../components/tasks/BulkActionBar.js";
import DoneCheckbox from "../components/tasks/DoneCheckbox.js";
import TaskPanel from "../components/tasks/TaskPanel.js";
import ColumnChecklist from "../components/tasks/ColumnChecklist.js";
import TaskTable from "../components/tasks/TaskTable.js";
import Icon from "../components/ui/Icon.js";
import ViewMenu from "../components/ui/ViewMenu.js";
import { useCategories } from "../hooks/categories/useCategories.js";
import { useTaskActions } from "../hooks/tasks/useTaskActions.js";
import { useTaskReport } from "../hooks/reports/useTaskReport.js";
import { endOfDayIso, formatDue, formatMinutes, startOfDayIso } from "../lib/dates.js";
import { useColumnPrefs } from "../lib/column-prefs.js";
import { readSession, writeSession } from "../lib/session-storage.js";
import { STATUS_LABELS } from "../lib/task-labels.js";
import "./ReportPage.css";

const PRIORITIES = ["1", "2", "3", "4", "5"];

const PRIORITY_FILTER_OPTIONS = [
    { value: "", label: "Any" },
    ...PRIORITIES.map((p) => ({ value: p, label: p })),
];

const STATUS_FILTER_OPTIONS = [
    { value: "", label: "Any status" },
    ...Object.entries(STATUS_LABELS).map(([value, label]) => ({ value, label })),
];

// The filter form's inputs, as text (what the <select>/<input> elements hold).
type FilterInputs = {
    priorityMin: string;
    priorityMax: string;
    categoryId: string;
    status: string;
    dueFrom: string;
    dueTo: string;
};

const EMPTY_FILTERS: FilterInputs = {
    priorityMin: "",
    priorityMax: "",
    categoryId: "",
    status: "",
    dueFrom: "",
    dueTo: "",
};

type View = "calendar" | "table";

// Remembered per browser tab, so going to the Tasks page to change something
// and coming back shows the same report, updated.
const FILTERS_KEY = "report-filters";
const VIEW_KEY = "report-view";

function isFilterInputs(value: unknown): value is FilterInputs {
    return (
        typeof value === "object" &&
        value !== null &&
        Object.keys(EMPTY_FILTERS).every(
            (key) => typeof (value as Record<string, unknown>)[key] === "string",
        )
    );
}

const isView = (value: unknown): value is View => value === "calendar" || value === "table";

const orUndefined = (value: string) => (value === "" ? undefined : value);

// Convert the form's text inputs into API filters, checked with the same
// schema the API uses, so bad ranges are caught before anything is sent.
function toQuery(inputs: FilterInputs) {
    return taskReportQuery.safeParse({
        priorityMin: orUndefined(inputs.priorityMin),
        priorityMax: orUndefined(inputs.priorityMax),
        categoryId: orUndefined(inputs.categoryId),
        status: orUndefined(inputs.status),
        dueFrom: startOfDayIso(inputs.dueFrom),
        dueTo: endOfDayIso(inputs.dueTo),
    });
}

function countActive(filters: FilterInputs): number {
    return Object.values(filters).filter((value) => value !== "").length;
}

// Requirement 2: choose filters, run the report, see matching tasks and totals.
// The report only changes when "Run report" is pressed or a task is changed
// (task edits refresh cached reports), so a before/after comparison is easy to show.
function ReportPage() {
    const filtersId = useId();
    const [inputs, setInputs] = useState<FilterInputs>(() =>
        readSession(FILTERS_KEY, EMPTY_FILTERS, isFilterInputs),
    );
    // The filters of the report currently shown. Empty = every task.
    const [appliedInputs, setAppliedInputs] = useState<FilterInputs>(inputs);
    const [applied, setApplied] = useState<TaskReportQuery>(() => {
        const result = toQuery(inputs);

        return result.success ? result.data : {};
    });
    const [filtersOpen, setFiltersOpen] = useState(false);
    const [columnPrefs, toggleColumn] = useColumnPrefs();
    const [view, setView] = useState<View>(() => readSession(VIEW_KEY, "calendar", isView));
    const [validationErrors, setValidationErrors] = useState<string[]>([]);

    const report = useTaskReport(applied);
    const actions = useTaskActions();
    // The task open in the side panel, by id so the panel always shows its latest saved data.
    const [openId, setOpenId] = useState<string | null>(null);
    const categories = useCategories();

    function set(key: keyof FilterInputs, value: string) {
        setInputs((current) => ({ ...current, [key]: value }));
    }

    function runReport(next: FilterInputs) {
        const result = toQuery(next);

        if (!result.success) {
            setValidationErrors(result.error.issues.map((issue) => issue.message));
            return;
        }

        setValidationErrors([]);
        setApplied(result.data);
        setAppliedInputs(next);
        setFiltersOpen(false);
        writeSession(FILTERS_KEY, next);
    }

    function changeView(next: View) {
        setView(next);
        writeSession(VIEW_KEY, next);
    }

    // "Priority 4–5 · Chemistry · Due Wed, Nov 11 – Tue, Nov 24", for the filters in use.
    function describe(filters: FilterInputs): string {
        const parts: string[] = [];

        if (filters.priorityMin !== "" || filters.priorityMax !== "") {
            parts.push(`Priority ${filters.priorityMin || "1"}–${filters.priorityMax || "5"}`);
        }

        if (filters.categoryId !== "") {
            const name = categories.data?.categories.find((c) => c.id === filters.categoryId)?.name;
            parts.push(name ?? "Selected category");
        }

        if (filters.status !== "") {
            parts.push(STATUS_LABELS[filters.status as TaskStatus]);
        }

        if (filters.dueFrom !== "" || filters.dueTo !== "") {
            const from =
                filters.dueFrom === ""
                    ? "any time"
                    : formatDue(startOfDayIso(filters.dueFrom) ?? null);
            const to =
                filters.dueTo === "" ? "any time" : formatDue(endOfDayIso(filters.dueTo) ?? null);
            parts.push(`Due ${from} – ${to}`);
        }

        return parts.length === 0 ? "All tasks" : parts.join(" · ");
    }

    const summary = report.data?.summary;
    const tasks = report.data?.tasks ?? [];
    // Undefined once the task is deleted or an edit moves it out of this report.
    const openTask = tasks.find((task) => task.id === openId);
    const activeCount = countActive(appliedInputs);

    function openFromReport(task: { id: string }) {
        setOpenId(task.id);
    }

    return (
        <div className={`page ${openTask ? "page-with-panel" : ""}`}>
            <h1 className="visually-hidden">Task report</h1>
            <div className="report-bar">
                <button
                    type="button"
                    className="disclosure"
                    aria-expanded={filtersOpen}
                    aria-controls={filtersId}
                    // The full list of active filters, on hover, instead of cluttering the button.
                    title={describe(appliedInputs)}
                    onClick={() => {
                        setFiltersOpen((open) => !open);
                    }}
                >
                    <Icon name="filter" />
                    <span>Filters</span>
                    {activeCount > 0 && <span className="badge">{activeCount}</span>}
                    <Icon name={filtersOpen ? "chevronUp" : "chevronDown"} />
                </button>
                {summary && (
                    <div className="stats">
                        <div className="stat">
                            <span className="stat-label">Tasks</span>
                            <span className="stat-value">{summary.count}</span>
                        </div>
                        <div className="stat">
                            <span className="stat-label">Total estimate</span>
                            <span className="stat-value">
                                {formatMinutes(summary.totalMinutes)}
                            </span>
                        </div>
                        <div className="stat">
                            <span className="stat-label">Avg. priority</span>
                            <span className="stat-value">
                                {summary.avgPriority === null
                                    ? "—"
                                    : summary.avgPriority.toFixed(1)}
                            </span>
                        </div>
                        <div className="stat">
                            <span className="stat-label">Done</span>
                            <span className="stat-value">{summary.doneCount}</span>
                        </div>
                        <div className="stat">
                            <span className="stat-label">Overdue</span>
                            <span
                                className={`stat-value ${summary.overdueCount > 0 ? "overdue" : ""}`}
                            >
                                {summary.overdueCount}
                            </span>
                        </div>
                    </div>
                )}
                <div className="report-bar-end">
                    {report.dataUpdatedAt > 0 && (
                        <span className="muted report-time">
                            {report.isFetching
                                ? "Updating..."
                                : `Generated ${new Date(report.dataUpdatedAt).toLocaleTimeString()}`}
                        </span>
                    )}
                    {view === "table" && (
                        <ViewMenu>
                            <ColumnChecklist prefs={columnPrefs} onToggle={toggleColumn} />
                        </ViewMenu>
                    )}
                    <div className="segmented" role="group" aria-label="Report view">
                        <button
                            type="button"
                            aria-pressed={view === "calendar"}
                            onClick={() => {
                                changeView("calendar");
                            }}
                        >
                            <Icon name="calendar" />
                            Calendar
                        </button>
                        <button
                            type="button"
                            aria-pressed={view === "table"}
                            onClick={() => {
                                changeView("table");
                            }}
                        >
                            <Icon name="list" />
                            Table
                        </button>
                    </div>
                </div>
            </div>

            <form
                id={filtersId}
                hidden={!filtersOpen}
                className="task-form report-filter-form"
                onSubmit={(event) => {
                    event.preventDefault();
                    runReport(inputs);
                }}
            >
                <label className="field span-3">
                    Priority from
                    <Dropdown
                        value={inputs.priorityMin}
                        onChange={(value) => {
                            set("priorityMin", value);
                        }}
                        options={PRIORITY_FILTER_OPTIONS}
                    />
                </label>

                <label className="field span-3">
                    Priority to
                    <Dropdown
                        value={inputs.priorityMax}
                        onChange={(value) => {
                            set("priorityMax", value);
                        }}
                        options={PRIORITY_FILTER_OPTIONS}
                    />
                </label>

                <label className="field span-3">
                    Category
                    <CategorySelect
                        emptyLabel="All categories"
                        value={inputs.categoryId}
                        onChange={(value) => {
                            set("categoryId", value);
                        }}
                    />
                </label>

                <label className="field span-3">
                    Status
                    <Dropdown
                        value={inputs.status}
                        onChange={(value) => {
                            set("status", value);
                        }}
                        options={STATUS_FILTER_OPTIONS}
                    />
                </label>

                <label className="field span-3">
                    Due from
                    <input
                        type="date"
                        value={inputs.dueFrom}
                        onChange={(event) => {
                            set("dueFrom", event.target.value);
                        }}
                    />
                </label>

                <label className="field span-3">
                    Due to
                    <input
                        type="date"
                        value={inputs.dueTo}
                        onChange={(event) => {
                            set("dueTo", event.target.value);
                        }}
                    />
                </label>

                <div className="form-actions span-6 align-end">
                    <button type="submit" className="button-primary">
                        Run report
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            setInputs(EMPTY_FILTERS);
                            runReport(EMPTY_FILTERS);
                        }}
                    >
                        Reset
                    </button>
                </div>

                {validationErrors.length > 0 && (
                    <ul className="form-errors span-12" role="alert">
                        {validationErrors.map((message) => (
                            <li key={message}>{message}</li>
                        ))}
                    </ul>
                )}
            </form>

            {report.isError && (
                <p className="form-errors" role="alert">
                    Could not load the report: {report.error.message}
                </p>
            )}

            <section className="card">
                {report.isLoading && <p className="muted">Loading report...</p>}
                {report.isSuccess && tasks.length === 0 && (
                    <div className="empty">
                        <p>No tasks match these filters.</p>
                    </div>
                )}

                {tasks.length > 0 &&
                    (view === "calendar" ? (
                        <TaskCalendar
                            tasks={tasks}
                            onOpen={openFromReport}
                            selectedId={openTask?.id ?? null}
                        />
                    ) : (
                        <TaskTable
                            onToggleDone={actions.toggleDone}
                            onSelectionChange={() => {
                                setOpenId(null);
                            }}
                            renderBulkBar={(selected, clear) => (
                                <BulkActionBar tasks={selected} onClear={clear} />
                            )}
                            tasks={tasks}
                            columnPrefs={columnPrefs}
                            showNotes
                            onOpen={openFromReport}
                            selectedId={openTask?.id ?? null}
                            renderLeading={(task) => (
                                <DoneCheckbox
                                    task={task}
                                    disabled={actions.pendingIds.has(task.id)}
                                    onToggleDone={actions.toggleDone}
                                    onChangeStatus={actions.changeStatus}
                                />
                            )}
                        />
                    ))}
            </section>

            <TaskPanel
                state={openTask ? { mode: "edit", task: openTask } : null}
                onClose={() => {
                    setOpenId(null);
                }}
                onDelete={actions.remove}
            />
        </div>
    );
}

export default ReportPage;
