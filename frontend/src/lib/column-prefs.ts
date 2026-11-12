import { useState } from "react";

import { readPreference, writePreference } from "./preferences.js";

// The task table's optional columns. Title and the status box are always there.
export type OptionalColumn = "category" | "priority" | "due" | "estimate";

export type ColumnPrefs = Record<OptionalColumn, boolean>;

export const COLUMN_LABELS: Record<OptionalColumn, string> = {
    category: "Category",
    priority: "Priority",
    due: "Due",
    estimate: "Estimate",
};

export const OPTIONAL_COLUMNS: OptionalColumn[] = ["category", "priority", "due", "estimate"];

// Estimate is off until asked for: it is rarely what you scan a list for.
export const DEFAULT_COLUMN_PREFS: ColumnPrefs = {
    category: true,
    priority: true,
    due: true,
    estimate: false,
};

const KEY = "task-columns";

function isColumnPrefs(value: unknown): value is ColumnPrefs {
    return (
        typeof value === "object" &&
        value !== null &&
        OPTIONAL_COLUMNS.every(
            (column) => column in value && typeof Reflect.get(value, column) === "boolean",
        )
    );
}

export function readColumnPrefs(): ColumnPrefs {
    return readPreference(KEY, DEFAULT_COLUMN_PREFS, isColumnPrefs);
}

export function writeColumnPrefs(prefs: ColumnPrefs): void {
    writePreference(KEY, prefs);
}

// For telling an optional column from "title" and "status", which are always shown.
export function isOptionalColumn(key: string): key is OptionalColumn {
    return OPTIONAL_COLUMNS.some((column) => column === key);
}

// The user's column choices, remembered between visits. The page that shows the
// Columns button and the table it controls share one copy of this.
export function useColumnPrefs(): [ColumnPrefs, (column: OptionalColumn) => void] {
    const [prefs, setPrefs] = useState<ColumnPrefs>(readColumnPrefs);

    function toggle(column: OptionalColumn) {
        const next = { ...prefs, [column]: !prefs[column] };
        setPrefs(next);
        writeColumnPrefs(next);
    }

    return [prefs, toggle];
}
