// Remembers a UI preference (such as how the task list is grouped) across visits
// using localStorage. Storage can be unavailable (private mode, blocked site
// data), so every failure falls back quietly: the app works, it just forgets.

export function readPreference<T>(
    key: string,
    fallback: T,
    isValid: (value: unknown) => value is T,
): T {
    try {
        const raw = localStorage.getItem(key);

        if (raw !== null) {
            const parsed: unknown = JSON.parse(raw);

            if (isValid(parsed)) {
                return parsed;
            }
        }
    } catch {
        // Unavailable or corrupted: use the fallback.
    }

    return fallback;
}

export function writePreference(key: string, value: unknown): void {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch {
        // Not critical.
    }
}
