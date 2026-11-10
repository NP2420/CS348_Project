// Due dates are picked as a calendar day and stored as 11:59 pm local time
// on that day, so "due Wednesday" means the end of Wednesday.

const pad = (value: number) => String(value).padStart(2, "0");

// "2026-11-11" (from <input type="date">) -> ISO timestamp, or null when empty.
export function dueDateInputToIso(value: string): string | null {
    if (value === "") {
        return null;
    }

    // A date-time string without an offset is parsed as local time.
    return new Date(`${value}T23:59`).toISOString();
}

// ISO timestamp -> "2026-11-11" in local time, for <input type="date">.
export function isoToDueDateInput(iso: string | null): string {
    if (iso === null) {
        return "";
    }

    const date = new Date(iso);

    return `${String(date.getFullYear())}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const dueFormat = new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
});

// ISO timestamp -> "Wed, Nov 11".
export function formatDue(iso: string | null): string {
    return iso === null ? "—" : dueFormat.format(new Date(iso));
}

// True when the date is before the start of today.
export function isPastDue(iso: string | null): boolean {
    if (iso === null) {
        return false;
    }

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    return new Date(iso) < startOfToday;
}

// Report date-range filters: "2026-11-10" -> start (00:00) or end (23:59:59.999)
// of that day in local time, as ISO timestamps. Empty input -> undefined (no filter).
export function startOfDayIso(value: string): string | undefined {
    return value === "" ? undefined : new Date(`${value}T00:00`).toISOString();
}

export function endOfDayIso(value: string): string | undefined {
    return value === "" ? undefined : new Date(`${value}T23:59:59.999`).toISOString();
}

// 135 -> "2 h 15 min", 45 -> "45 min".
export function formatMinutes(total: number): string {
    const hours = Math.floor(total / 60);
    const minutes = total % 60;

    if (hours === 0) {
        return `${String(minutes)} min`;
    }

    return minutes === 0 ? `${String(hours)} h` : `${String(hours)} h ${String(minutes)} min`;
}
