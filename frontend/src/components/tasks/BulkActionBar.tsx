import { useEffect, useEffectEvent } from "react";
import type { TaskDto, TaskStatus } from "shared";

import { useCategories } from "../../hooks/categories/useCategories.js";
import { useTaskActions } from "../../hooks/tasks/useTaskActions.js";
import { dueDateInputToIso } from "../../lib/dates.js";
import { isTyping } from "../../lib/keyboard.js";
import { STATUS_LABELS } from "../../lib/task-labels.js";
import Dropdown from "../ui/Dropdown.js";
import Icon from "../ui/Icon.js";

type BulkActionBarProps = {
    /** The selected tasks. */
    tasks: readonly TaskDto[];
    onClear: () => void;
};

const STATUSES: TaskStatus[] = ["todo", "in_progress", "done"];

const pad = (value: number) => String(value).padStart(2, "0");

// Today plus `days`, as "2026-11-11" (what dueDateInputToIso expects).
function dayInput(days: number): string {
    const date = new Date();
    date.setDate(date.getDate() + days);

    return `${String(date.getFullYear())}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// The bar that appears at the bottom while rows are selected: change or delete
// all of them at once. It also owns the keys that act on a selection: Delete
// removes the selected tasks and Escape clears the selection.
function BulkActionBar({ tasks, onClear }: BulkActionBarProps) {
    const actions = useTaskActions();
    const categories = useCategories();
    const count = tasks.length;
    const noun = count === 1 ? "task" : "tasks";

    const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
        if (isTyping(event.target) || event.ctrlKey || event.metaKey || event.altKey) {
            return;
        }

        if (event.key === "Escape" && !event.defaultPrevented) {
            event.preventDefault();
            onClear();
        } else if (event.key === "Delete" || event.key === "Backspace") {
            event.preventDefault();
            void actions.removeMany(tasks);
        }
    });

    useEffect(() => {
        window.addEventListener("keydown", onKeyDown);

        return () => {
            window.removeEventListener("keydown", onKeyDown);
        };
    }, []);

    return (
        <div className="bulk-bar" role="toolbar" aria-label="Actions for the selected tasks">
            <button
                type="button"
                className="bulk-clear"
                title="Clear selection (Esc)"
                aria-label="Clear selection"
                onClick={onClear}
            >
                <Icon name="x" size={16} />
            </button>
            <span className="bulk-count">{count} selected</span>
            <span className="bulk-divider" aria-hidden="true" />

            <Dropdown
                variant="ghost"
                ariaLabel="Set status"
                placeholder="Status"
                value=""
                options={STATUSES.map((status) => ({
                    value: status,
                    label: STATUS_LABELS[status],
                }))}
                onChange={(value) => {
                    const status = STATUSES.find((item) => item === value);

                    if (status) {
                        void actions.updateMany(
                            tasks,
                            { status },
                            `Set ${String(count)} ${noun} to ${STATUS_LABELS[status].toLowerCase()}`,
                        );
                    }
                }}
            />

            <Dropdown
                variant="ghost"
                ariaLabel="Set priority"
                placeholder="Priority"
                value=""
                options={[5, 4, 3, 2, 1].map((priority) => ({
                    value: String(priority),
                    label: `Priority ${String(priority)}`,
                }))}
                onChange={(value) => {
                    const priority = Number(value);

                    void actions.updateMany(
                        tasks,
                        { priority },
                        `Set priority ${String(priority)} on ${String(count)} ${noun}`,
                    );
                }}
            />

            <Dropdown
                variant="ghost"
                ariaLabel="Set category"
                placeholder="Category"
                value=""
                options={[
                    { value: "none", label: "No category" },
                    ...(categories.data?.categories.map((category) => ({
                        value: category.id,
                        label: category.name,
                        swatch: category.color,
                    })) ?? []),
                ]}
                onChange={(value) => {
                    void actions.updateMany(
                        tasks,
                        { categoryId: value === "none" ? null : value },
                        `Moved ${String(count)} ${noun}`,
                    );
                }}
            />

            <Dropdown
                variant="ghost"
                ariaLabel="Set due date"
                placeholder="Due"
                value=""
                options={[
                    { value: dayInput(0), label: "Today" },
                    { value: dayInput(1), label: "Tomorrow" },
                    { value: dayInput(7), label: "In a week" },
                    { value: "none", label: "No due date" },
                ]}
                onChange={(value) => {
                    void actions.updateMany(
                        tasks,
                        { dueAt: value === "none" ? null : dueDateInputToIso(value) },
                        `Changed the due date of ${String(count)} ${noun}`,
                    );
                }}
            />

            <span className="bulk-divider" aria-hidden="true" />

            <button
                type="button"
                className="bulk-delete"
                title="Delete (Delete key)"
                onClick={() => {
                    void actions.removeMany(tasks);
                }}
            >
                <Icon name="trash" size={15} />
                Delete
            </button>
        </div>
    );
}

export default BulkActionBar;
