import { QueryClient } from "@tanstack/react-query";

import { ApiError } from "../api/client.js";

export const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            // Retry network blips and server errors once, but never 4xx responses:
            // a 401/403/404 won't change by asking again.
            retry: (failureCount, error) => {
                if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
                    return false;
                }

                return failureCount < 1;
            },
        },
    },
});
