import { defineConfig } from "vitest/config";

export default defineConfig({
    test: {
        environment: "node",
        setupFiles: ["./vitest.setup.ts"],
        testTimeout: 10000,
        // Test files share one database, so run them one at a time.
        fileParallelism: false,
    },
});
