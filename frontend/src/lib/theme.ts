import type { UserTheme } from "shared";

import { deriveStrongVariant, isDarkBackground, type EffectiveMode } from "./color.js";
import { DARK_PALETTE, LIGHT_PALETTE } from "./theme-constants.js";

function resolveEffectiveMode(mode: UserTheme["mode"]): EffectiveMode {
    if (mode !== "system") {
        return mode;
    }

    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function resolveIsDark(theme: UserTheme): boolean {
    if (theme.background) {
        return isDarkBackground(theme.background);
    }

    return resolveEffectiveMode(theme.mode) === "dark";
}

const CUSTOM_BACKGROUND_PROPERTIES = [
    "--color-paper",
    "--color-ink",
    "--color-border",
    "--color-muted",
    "--color-danger",
    "--color-danger-strong",
];

// Wipes every custom property/attribute applyTheme can set, back to the app's CSS defaults.
export function clearTheme() {
    const root = document.documentElement;

    delete root.dataset.theme;
    for (const property of CUSTOM_BACKGROUND_PROPERTIES) {
        root.style.removeProperty(property);
    }
    root.style.removeProperty("--color-primary");
    root.style.removeProperty("--color-primary-strong");
    root.style.removeProperty("--color-accent");
}

export function applyTheme(theme: UserTheme | undefined) {
    if (!theme) {
        clearTheme();
        return;
    }

    const root = document.documentElement;
    const dark = resolveIsDark(theme);

    if (theme.background) {
        root.dataset.theme = dark ? "dark" : "light";

        const palette = dark ? DARK_PALETTE : LIGHT_PALETTE;
        root.style.setProperty("--color-paper", theme.background);
        root.style.setProperty("--color-ink", palette.ink);
        root.style.setProperty("--color-border", palette.border);
        root.style.setProperty("--color-muted", palette.muted);
        root.style.setProperty("--color-danger", palette.danger);
        root.style.setProperty("--color-danger-strong", palette.dangerStrong);
    } else {
        if (theme.mode === "system") {
            delete root.dataset.theme;
        } else {
            root.dataset.theme = theme.mode;
        }

        for (const property of CUSTOM_BACKGROUND_PROPERTIES) {
            root.style.removeProperty(property);
        }
    }

    if (theme.primary) {
        root.style.setProperty("--color-primary", theme.primary);
        root.style.setProperty(
            "--color-primary-strong",
            deriveStrongVariant(theme.primary, dark ? "dark" : "light"),
        );
    } else {
        root.style.removeProperty("--color-primary");
        root.style.removeProperty("--color-primary-strong");
    }

    if (theme.accent) {
        root.style.setProperty("--color-accent", theme.accent);
    } else {
        root.style.removeProperty("--color-accent");
    }
}
