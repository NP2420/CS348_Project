import { defineConfig } from "vitest/config";

export default defineConfig({
    test: {
        environment: "node",
        setupFiles: ["./vitest.setup.ts"],
        testTimeout: 10000,
        // Prevent race issues in tests
        fileParallelism: false,
    },
});
