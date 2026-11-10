import { useState } from "react";
import { taskReportQuery, type TaskReportQuery, type TaskStatus } from "shared";

import CategorySelect from "../components/categories/CategorySelect.js";
import { useCategories } from "../hooks/categories/useCategories.js";
import { useTaskReport } from "../hooks/reports/useTaskReport.js";
import { endOfDayIso, formatDue, formatMinutes, isPastDue, startOfDayIso } from "../lib/dates.js";
import { STATUS_LABELS } from "../lib/task-labels.js";

const PRIORITIES = ["1", "2", "3", "4", "5"];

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

const orUndefined = (value: string) => (value === "" ? undefined : value);

// Remember the last report's filters for this browser tab, so going to the
// Tasks page to change something and coming back shows the same report,
// updated. Storage can be unavailable (e.g. private mode), so failures are ignored.
const STORAGE_KEY = "report-filters";

function loadSavedFilters(): FilterInputs {
    try {
        const raw = sessionStorage.getItem(STORAGE_KEY);

        if (raw !== null) {
            return { ...EMPTY_FILTERS, ...(JSON.parse(raw) as Partial<FilterInputs>) };
        }
    } catch {
        // Fall through to the defaults.
    }

    return EMPTY_FILTERS;
}

function saveFilters(filters: FilterInputs): void {
    try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(filters));
    } catch {
        // Not critical: the report still works, it just won't be remembered.
    }
}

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

// Requirement 2: choose filters, run the report, see matching tasks and totals.
// The report only changes when "Run report" is pressed or a task is changed
// (task edits refresh cached reports), so a before/after comparison is easy to show.
function ReportPage() {
    const [inputs, setInputs] = useState<FilterInputs>(loadSavedFilters);
    // The filters of the report currently shown. Empty = every task.
    const [appliedInputs, setAppliedInputs] = useState<FilterInputs>(inputs);
    const [applied, setApplied] = useState<TaskReportQuery>(() => {
        const result = toQuery(inputs);

        return result.success ? result.data : {};
    });
    const [validationErrors, setValidationErrors] = useState<string[]>([]);

    const report = useTaskReport(applied);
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
        saveFilters(next);
    }

    // "Priority 4–5 · Chemistry · Due Nov 10 – Nov 24", for the filters in use.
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

    return (
        <div className="page">
            <div className="page-header">
                <h1>Report</h1>
                <p className="muted">Filter your tasks and see the totals.</p>
            </div>

            <section className="card">
                <h2>Filters</h2>
                <form
                    className="task-form"
                    onSubmit={(event) => {
                        event.preventDefault();
                        runReport(inputs);
                    }}
                >
                    <label className="field span-3">
                        Priority from
                        <select
                            value={inputs.priorityMin}
                            onChange={(event) => {
                                set("priorityMin", event.target.value);
                            }}
                        >
                            <option value="">Any</option>
                            {PRIORITIES.map((p) => (
                                <option key={p} value={p}>
                                    {p}
                                </option>
                            ))}
                        </select>
                    </label>

                    <label className="field span-3">
                        Priority to
                        <select
                            value={inputs.priorityMax}
                            onChange={(event) => {
                                set("priorityMax", event.target.value);
                            }}
                        >
                            <option value="">Any</option>
                            {PRIORITIES.map((p) => (
                                <option key={p} value={p}>
                                    {p}
                                </option>
                            ))}
                        </select>
                    </label>

                    <label className="field span-3">
                        Category
                        <CategorySelect
                            emptyLabel="All categories"
                            value={inputs.categoryId}
                            onChange={(event) => {
                                set("categoryId", event.target.value);
                            }}
                        />
                    </label>

                    <label className="field span-3">
                        Status
                        <select
                            value={inputs.status}
                            onChange={(event) => {
                                set("status", event.target.value);
                            }}
                        >
                            <option value="">Any status</option>
                            {Object.entries(STATUS_LABELS).map(([value, label]) => (
                                <option key={value} value={value}>
                                    {label}
                                </option>
                            ))}
                        </select>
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
            </section>

            {report.isError && (
                <p className="form-errors" role="alert">
                    Could not load the report: {report.error.message}
                </p>
            )}

            <section className="card">
                <div className="card-header">
                    <div>
                        <h2>Results</h2>
                        <p className="muted report-filters">{describe(appliedInputs)}</p>
                    </div>
                    {report.dataUpdatedAt > 0 && (
                        <span className="muted report-time">
                            {report.isFetching
                                ? "Updating..."
                                : `Generated ${new Date(report.dataUpdatedAt).toLocaleTimeString()}`}
                        </span>
                    )}
                </div>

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

                {report.isLoading && <p className="muted">Loading report...</p>}
                {report.isSuccess && tasks.length === 0 && (
                    <p className="muted">No tasks match these filters.</p>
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
                                </tr>
                            </thead>
                            <tbody>
                                {tasks.map((task) => (
                                    <tr
                                        key={task.id}
                                        className={task.status === "done" ? "row-done" : ""}
                                    >
                                        <td className="col-title">
                                            <div className="task-title">{task.title}</div>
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

export default ReportPage;
