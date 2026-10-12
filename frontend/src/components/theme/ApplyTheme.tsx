import { useEffect } from "react";

import { useCurrentUser } from "../../hooks/auth/useAuth.js";
import { applyTheme } from "../../lib/theme.js";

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
