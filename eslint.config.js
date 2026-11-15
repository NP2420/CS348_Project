// @ts-check

import js from "@eslint/js";
import tseslint from "typescript-eslint";
import globals from "globals";
import react from "eslint-plugin-react";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import prettier from "eslint-config-prettier";

export default tseslint.config(
    {
        ignores: [
            "**/dist/**",
            "**/build/**",
            "**/coverage/**",
            "**/node_modules/**",
            "**/*.config.js",
            "**/*.config.ts",
        ],
    },

    {
        files: ["**/*.{ts,tsx}"],

        extends: [
            js.configs.recommended,
            ...tseslint.configs.strictTypeChecked,
            ...tseslint.configs.stylisticTypeChecked,
        ],

        languageOptions: {
            parserOptions: {
                projectService: true,
                tsconfigRootDir: import.meta.dirname,
            },
        },

        rules: {
            "@typescript-eslint/no-floating-promises": "error",
            "@typescript-eslint/no-misused-promises": [
                "error",
                { checksVoidReturn: { attributes: false } },
            ],
            "@typescript-eslint/await-thenable": "error",
            "@typescript-eslint/require-await": "error",
            "@typescript-eslint/use-unknown-in-catch-callback-variable": "error",

            "@typescript-eslint/no-non-null-assertion": "warn",
            "@typescript-eslint/consistent-type-definitions": "off",
            "@typescript-eslint/consistent-type-assertions": [
                "warn",
                { assertionStyle: "as", objectLiteralTypeAssertions: "never" },
            ],

            "@typescript-eslint/no-explicit-any": "error",
            "@typescript-eslint/no-unsafe-assignment": "error",
            "@typescript-eslint/no-unsafe-member-access": "error",
            "@typescript-eslint/no-unsafe-call": "error",
            "@typescript-eslint/no-unsafe-return": "error",
            "@typescript-eslint/no-unsafe-argument": "error",

            "@typescript-eslint/consistent-type-imports": [
                "error",
                { prefer: "type-imports", fixStyle: "inline-type-imports" },
            ],

            "@typescript-eslint/no-unused-vars": [
                "error",
                {
                    argsIgnorePattern: "^_",
                    varsIgnorePattern: "^_",
                    caughtErrorsIgnorePattern: "^_",
                },
            ],

            eqeqeq: ["error", "always", { null: "ignore" }],
            "no-var": "error",
            "prefer-const": "error",
            "object-shorthand": "error",
        },
    },

    {
        files: ["shared/**/*.ts"],

        languageOptions: {
            globals: {},
        },

        rules: {
            "no-restricted-imports": [
                "error",
                {
                    patterns: [
                        {
                            group: [
                                "pg",
                                "pg-*",
                                "node:*",
                                "fs",
                                "path",
                                "crypto",
                                "express",
                                "express-*",
                                "argon2",
                                "pino",
                            ],
                            message:
                                "shared/ is imported by the browser. Keep Node-only and server-only code in backend/.",
                        },
                        {
                            group: ["../../backend/*", "../../frontend/*"],
                            message:
                                "shared/ must not depend on its consumers. Dependencies point inward only.",
                        },
                    ],
                },
            ],

            "no-console": "error",
        },
    },

    {
        files: ["backend/**/*.ts"],

        languageOptions: {
            globals: globals.node,
        },

        rules: {
            "no-console": "error",

            "no-restricted-imports": [
                "error",
                {
                    patterns: [
                        {
                            group: ["../../frontend/*"],
                            message: "The backend must not import frontend code.",
                        },
                    ],
                },
            ],

            "no-restricted-properties": [
                "error",
                {
                    object: "process",
                    property: "env",
                    message:
                        "Import `config` from config/index.ts instead. Only that module reads process.env.",
                },
            ],
        },
    },

    {
        // Allowed to read process.env: the config module, the entry point, and the
        // test setup (which points the config at the test database).
        files: ["backend/src/config/**/*.ts", "backend/src/server.ts", "backend/vitest.setup.ts"],
        rules: {
            "no-restricted-properties": "off",
            "no-console": "off",
        },
    },

    {
        files: ["backend/src/modules/**/*.repository.ts", "backend/src/modules/**/*.queries.ts"],
        rules: {
            "@typescript-eslint/restrict-template-expressions": [
                "error",
                { allowNumber: false, allowBoolean: false },
            ],
        },
    },

    {
        files: ["frontend/**/*.{ts,tsx}"],

        extends: [react.configs.flat.recommended, react.configs.flat["jsx-runtime"]],

        languageOptions: {
            globals: globals.browser,
            parserOptions: {
                ecmaFeatures: { jsx: true },
            },
        },

        settings: {
            react: { version: "detect" },
        },

        plugins: {
            "react-hooks": reactHooks,
            "react-refresh": reactRefresh,
        },

        rules: {
            ...reactHooks.configs.recommended.rules,

            "react-hooks/exhaustive-deps": "error",

            "react-refresh/only-export-components": ["warn", { allowConstantExport: true }],

            "no-restricted-globals": [
                "error",
                {
                    name: "fetch",
                    message:
                        "Use apiFetch from api/client.ts, which handles credentials and error translation.",
                },
            ],

            "no-restricted-imports": [
                "error",
                {
                    patterns: [
                        {
                            group: ["../../backend/*", "**/backend/**"],
                            message:
                                "Frontend must not import backend code. Row types carry password hashes; use shared for the wire contract.",
                        },
                    ],
                },
            ],

            "no-console": ["warn", { allow: ["warn", "error"] }],
        },
    },

    {
        files: ["frontend/src/api/client.ts"],
        rules: { "no-restricted-globals": "off" },
    },

    {
        files: ["**/*.{test,spec}.{ts,tsx}", "**/tests/**/*.{ts,tsx}"],

        languageOptions: {
            globals: { ...globals.node, ...globals.browser },
        },

        rules: {
            "@typescript-eslint/no-non-null-assertion": "off",
            "@typescript-eslint/no-unsafe-assignment": "off",
            "@typescript-eslint/no-unsafe-member-access": "off",
            "no-console": "off",
            "no-restricted-properties": "off",
        },
    },

    prettier,
);
