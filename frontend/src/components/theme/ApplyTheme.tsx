import { useEffect } from "react";
import type { UserTheme } from "shared";

import { useCurrentUser } from "../../hooks/auth/useAuth.js";
import { deriveStrongVariant, isDarkBackground, type EffectiveMode } from "../../lib/color.js";
import { DARK_PALETTE, LIGHT_PALETTE } from "../../lib/theme-constants.js";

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

const CUSTOM_BACKGROUND_PROPERTIES = ["--color-paper", "--color-ink", "--color-border", "--color-muted", "--color-danger", "--color-danger-strong"];

function applyTheme(theme: UserTheme | undefined) {
    const root = document.documentElement;

    if (!theme) {
        delete root.dataset.theme;
        for (const property of CUSTOM_BACKGROUND_PROPERTIES) {
            root.style.removeProperty(property);
        }
        root.style.removeProperty("--color-primary");
        root.style.removeProperty("--color-primary-strong");
        root.style.removeProperty("--color-accent");
        return;
    }

    if (theme.mode === "system") {
        delete root.dataset.theme;
    } else {
        root.dataset.theme = theme.mode;
    }

    const dark = resolveIsDark(theme);

    if (theme.background) {
        const palette = dark ? DARK_PALETTE : LIGHT_PALETTE;
        root.style.setProperty("--color-paper", theme.background);
        root.style.setProperty("--color-ink", palette.ink);
        root.style.setProperty("--color-border", palette.border);
        root.style.setProperty("--color-muted", palette.muted);
        root.style.setProperty("--color-danger", palette.danger);
        root.style.setProperty("--color-danger-strong", palette.dangerStrong);
    } else {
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

export function ApplyTheme() {
    const { data } = useCurrentUser();
    const theme = data?.user.theme;

    useEffect(() => {
        applyTheme(theme);

        if (!theme) {
            return;
        }

        if (theme.background || theme.mode !== "system" || (!theme.primary && !theme.accent)) {
            return;
        }

        const media = window.matchMedia("(prefers-color-scheme: dark)");
        const handleChange = () => {
            applyTheme(theme);
        };

        media.addEventListener("change", handleChange);
        return () => {
            media.removeEventListener("change", handleChange);
        };
    }, [theme]);

    return null;
}
