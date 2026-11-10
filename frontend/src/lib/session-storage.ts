// Small per-tab memory (sessionStorage) for UI preferences such as the
// report's filters. Storage can be unavailable (private mode, blocked site
// data), so every failure falls back quietly: the app still works, it just
// doesn't remember.

export function readSession<T>(
    key: string,
    fallback: T,
    isValid: (value: unknown) => value is T,
): T {
    try {
        const raw = sessionStorage.getItem(key);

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

export function writeSession(key: string, value: unknown): void {
    try {
        sessionStorage.setItem(key, JSON.stringify(value));
    } catch {
        // Not critical.
    }
}
