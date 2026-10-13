import { errorResponse } from "shared";

export class ApiError extends Error {
    readonly status: number;
    readonly code: string;
    readonly details?: unknown;
    readonly requestId?: string;

    constructor(
        status: number,
        code: string,
        message: string,
        details?: unknown,
        requestId?: string,
    ) {
        super(message);
        this.name = "ApiError";

        this.status = status;
        this.code = code;
        this.details = details;

        if (requestId !== undefined) {
            this.requestId = requestId;
        }
    }

    /** Field-level validation errors, keyed by field name, when present. */
    get fieldErrors(): Record<string, string[]> | undefined {
        if (this.code !== "VALIDATION_ERROR") {
            return undefined;
        }

        const details = this.details as { fieldErrors?: Record<string, string[]> } | undefined;

        return details?.fieldErrors;
    }
}

type RequestOptions = {
    method?: "GET" | "POST" | "PATCH" | "DELETE";
    body?: unknown;
    signal?: AbortSignal;
};

const CSRF_COOKIE_NAME = "csrf";

function getCsrfToken(): string | undefined {
    const match = new RegExp(`(?:^|; )${CSRF_COOKIE_NAME}=([^;]*)`).exec(document.cookie);

    return match?.[1] ? decodeURIComponent(match[1]) : undefined;
}

export async function apiFetch<T>(
    path: string,
    schema: { parse: (data: unknown) => T },
    options: RequestOptions = {},
): Promise<T> {
    const { method = "GET", body, signal } = options;
    const hasBody = body !== undefined;

    const headers: Record<string, string> = {};

    if (hasBody) {
        headers["Content-Type"] = "application/json";
    }

    if (method !== "GET") {
        const csrfToken = getCsrfToken();

        if (csrfToken) {
            headers["X-CSRF-Token"] = csrfToken;
        }
    }

    let response: Response;

    try {
        response = await fetch(`/api${path}`, {
            method,
            credentials: "include",
            ...(Object.keys(headers).length > 0 && { headers }),
            ...(hasBody && { body: JSON.stringify(body) }),
            ...(signal && { signal }),
        });
    } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
            throw error;
        }

        throw new ApiError(0, "NETWORK_ERROR", "Unable to connect to the server.");
    }

    if (!response.ok) {
        throw await toApiError(response);
    }

    if (response.status === 204) {
        return undefined as T;
    }

    return schema.parse(await response.json());
}

async function toApiError(response: Response): Promise<ApiError> {
    try {
        const parsed = errorResponse.parse(await response.json());

        return new ApiError(
            response.status,
            parsed.error.code,
            parsed.error.message,
            parsed.error.details,
            parsed.error.requestId,
        );
    } catch {
        return new ApiError(
            response.status,
            "UNKNOWN_ERROR",
            `Request failed with status ${String(response.status)}`,
        );
    }
}
