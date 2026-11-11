import { useMemo, useState } from "react";
import type { TaskDto } from "shared";

import { isPastDue, isoToDueDateInput } from "../../lib/dates.js";
import Icon from "../ui/Icon.js";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MAX_CHIPS = 4;

const monthLabel = new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" });
const agendaLabel = new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
});

// "2026-11-10" for a local date (same format as the date inputs).
function dayKey(date: Date): string {
    return isoToDueDateInput(date.toISOString());
}

function startOfMonth(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), 1);
}

function addMonths(date: Date, months: number): Date {
    return new Date(date.getFullYear(), date.getMonth() + months, 1);
}

// Every day shown for a month: whole weeks, Sunday to Saturday.
function visibleDays(month: Date): Date[] {
    const first = startOfMonth(month);
    const start = new Date(first);
    start.setDate(first.getDate() - first.getDay());

    const last = new Date(month.getFullYear(), month.getMonth() + 1, 0);
    const end = new Date(last);
    end.setDate(last.getDate() + (6 - last.getDay()));

    const days: Date[] = [];

    for (const day = new Date(start); day <= end; day.setDate(day.getDate() + 1)) {
        days.push(new Date(day));
    }

    return days;
}

type TaskChipProps = {
    task: TaskDto;
    /** Called when the chip is clicked. Omit for a read-only chip. */
    onOpen?: ((task: TaskDto) => void) | undefined;
    selected: boolean;
};

function TaskChip({ task, onOpen, selected }: TaskChipProps) {
    const overdue = task.status !== "done" && isPastDue(task.dueAt);
    const content = (
        <>
            <span className="chip-title">{task.title}</span>
            {task.priority >= 4 && (
                <span className={`chip-priority priority-${String(task.priority)}`}>
                    {task.priority}
                </span>
            )}
        </>
    );

    return (
        <li
            className={[
                "chip",
                task.status === "done" ? "chip-done" : "",
                overdue ? "chip-overdue" : "",
                selected ? "chip-selected" : "",
                onOpen ? "chip-clickable" : "",
            ].join(" ")}
            style={{ borderLeftColor: task.categoryColor ?? undefined }}
            title={[
                task.title,
                task.categoryName ?? "No category",
                `Priority ${String(task.priority)}`,
                task.estMinutes === null ? null : `${String(task.estMinutes)} min`,
            ]
                .filter(Boolean)
                .join(" · ")}
        >
            {onOpen ? (
                <button
                    type="button"
                    className="chip-button"
                    aria-pressed={selected}
                    onClick={() => {
                        onOpen(task);
                    }}
                >
                    {content}
                </button>
            ) : (
                content
            )}
        </li>
    );
}

type TaskCalendarProps = {
    tasks: readonly TaskDto[];
    /** Called when a task's chip is clicked (the Report page opens it for editing). */
    onOpen?: (task: TaskDto) => void;
    /** The chip of the task that is open elsewhere is highlighted. */
    selectedId?: string | null;
};

// The report's tasks on a month calendar, placed on their due dates.
// Tasks without a due date are listed underneath.
function TaskCalendar({ tasks, onOpen, selectedId = null }: TaskCalendarProps) {
    const [month, setMonth] = useState(() => startOfMonth(new Date()));
    const [expandedDay, setExpandedDay] = useState<string | null>(null);

    const { byDay, undated } = useMemo(() => {
        const grouped = new Map<string, TaskDto[]>();
        const noDate: TaskDto[] = [];

        for (const task of tasks) {
            if (task.dueAt === null) {
                noDate.push(task);
                continue;
            }

            const key = isoToDueDateInput(task.dueAt);
            grouped.set(key, [...(grouped.get(key) ?? []), task]);
        }

        return { byDay: grouped, undated: noDate };
    }, [tasks]);

    const days = useMemo(() => visibleDays(month), [month]);
    const todayKey = dayKey(new Date());
    const monthDays = days.filter((day) => day.getMonth() === month.getMonth());
    const inMonth = monthDays.reduce((sum, day) => sum + (byDay.get(dayKey(day))?.length ?? 0), 0);
    const datedTotal = tasks.length - undated.length;

    return (
        <div className="calendar">
            <div className="calendar-header">
                <div className="calendar-nav">
                    <button
                        type="button"
                        className="icon-button"
                        aria-label="Previous month"
                        title="Previous month"
                        onClick={() => {
                            setMonth((current) => addMonths(current, -1));
                        }}
                    >
                        <Icon name="chevronLeft" />
                    </button>
                    <button
                        type="button"
                        className="icon-button"
                        aria-label="Next month"
                        title="Next month"
                        onClick={() => {
                            setMonth((current) => addMonths(current, 1));
                        }}
                    >
                        <Icon name="chevronRight" />
                    </button>
                    <h3 aria-live="polite">{monthLabel.format(month)}</h3>
                </div>
                <div className="calendar-meta">
                    <span className="muted">
                        {inMonth} of {datedTotal} dated {datedTotal === 1 ? "task" : "tasks"} this
                        month
                    </span>
                </div>
            </div>

            {/* Month grid (wide screens) */}
            <div className="calendar-grid" role="grid" aria-label={monthLabel.format(month)}>
                {WEEKDAYS.map((weekday) => (
                    <div key={weekday} className="calendar-weekday" role="columnheader">
                        {weekday}
                    </div>
                ))}
                {days.map((day) => {
                    const key = dayKey(day);
                    const dayTasks = byDay.get(key) ?? [];
                    const expanded = expandedDay === key;
                    const shown = expanded ? dayTasks : dayTasks.slice(0, MAX_CHIPS);
                    const hidden = dayTasks.length - shown.length;

                    return (
                        <div
                            key={key}
                            role="gridcell"
                            className={[
                                "calendar-day",
                                day.getMonth() === month.getMonth() ? "" : "calendar-day-outside",
                                key === todayKey ? "calendar-day-today" : "",
                            ].join(" ")}
                        >
                            <span className="calendar-date">{day.getDate()}</span>
                            {shown.length > 0 && (
                                <ul className="chips">
                                    {shown.map((task) => (
                                        <TaskChip
                                            key={task.id}
                                            task={task}
                                            onOpen={onOpen}
                                            selected={selectedId === task.id}
                                        />
                                    ))}
                                </ul>
                            )}
                            {(hidden > 0 || expanded) && dayTasks.length > MAX_CHIPS && (
                                <button
                                    type="button"
                                    className="calendar-more"
                                    onClick={() => {
                                        setExpandedDay(expanded ? null : key);
                                    }}
                                >
                                    {expanded ? "Show less" : `+${String(hidden)} more`}
                                </button>
                            )}
                        </div>
                    );
                })}
            </div>

            {/* Agenda list (narrow screens): only the days that have tasks */}
            <ol className="calendar-agenda">
                {monthDays
                    .filter((day) => byDay.has(dayKey(day)))
                    .map((day) => (
                        <li key={dayKey(day)}>
                            <span
                                className={`agenda-date ${dayKey(day) === todayKey ? "agenda-today" : ""}`}
                            >
                                {agendaLabel.format(day)}
                            </span>
                            <ul className="chips">
                                {(byDay.get(dayKey(day)) ?? []).map((task) => (
                                    <TaskChip
                                        key={task.id}
                                        task={task}
                                        onOpen={onOpen}
                                        selected={selectedId === task.id}
                                    />
                                ))}
                            </ul>
                        </li>
                    ))}
                {inMonth === 0 && <li className="muted">No tasks due this month.</li>}
            </ol>

            {undated.length > 0 && (
                <div className="calendar-undated">
                    <h3>No due date ({undated.length})</h3>
                    <ul className="chips chips-inline">
                        {undated.map((task) => (
                            <TaskChip
                                key={task.id}
                                task={task}
                                onOpen={onOpen}
                                selected={selectedId === task.id}
                            />
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
}

export default TaskCalendar;
