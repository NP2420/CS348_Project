const UNIQUE_VIOLATION = "23505";
const FOREIGN_KEY_VIOLATION = "23503";
const CHECK_VIOLATION = "23514";
const NOT_NULL_VIOLATION = "23502";

type PostgresError = Error & { code: string; constraint?: string };

function isPostgresError(error: unknown): error is PostgresError {
    return (
        error instanceof Error &&
        "code" in error &&
        typeof (error as { code: unknown }).code === "string"
    );
}

/* 23505: Unique Violation */
export function isUniqueViolation(
    error: unknown,
    constraint?: string
): boolean {
    if (!isPostgresError(error) || error.code !== UNIQUE_VIOLATION) {
        return false;
    }

    return constraint === undefined || error.constraint === constraint;
}

/* 23503: Foreign Key Violation */
export function isForeignKeyViolation(
    error: unknown,
    constraint?: string
): boolean {
    if (!isPostgresError(error) || error.code !== FOREIGN_KEY_VIOLATION) {
        return false;
    }

    return constraint === undefined || error.constraint === constraint;
}

/* 23514: Check Violation */
export function isCheckViolation(error: unknown, constraint?: string): boolean {
    if (!isPostgresError(error) || error.code !== CHECK_VIOLATION) {
        return false;
    }

    return constraint === undefined || error.constraint === constraint;
}

/* 23502: Not Null Violation */
export function isNotNullViolation(error: unknown): boolean {
    return isPostgresError(error) && error.code === NOT_NULL_VIOLATION;
}