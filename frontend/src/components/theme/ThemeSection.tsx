import type { UserTheme } from "shared";

import { Alert } from "../ui/Alert.js";
import { Button } from "../ui/Button.js";
import { Card } from "../ui/Card.js";
import { useUpdateTheme } from "../../hooks/auth/useAuth.js";
import { ACCENT_PRESETS, BACKGROUND_PRESETS, PRIMARY_PRESETS } from "../../lib/theme-presets.js";
import { ColorPicker } from "./ColorPicker.js";

const MODE_LABELS = { system: "System", light: "Light", dark: "Dark" } as const;

export function ThemeSection({ theme }: { theme: UserTheme }) {
    const updateTheme = useUpdateTheme();

    function save(next: UserTheme) {
        updateTheme.mutate(next);
    }

    return (
        <Card
            title="Appearance"
            description="Changes apply immediately and sync to your account. Background overrides mode's default."
        >
            <div className="flex flex-col gap-6">
                <div>
                    <p className="mb-2 text-sm font-medium text-ink">Mode</p>
                    <div className="flex gap-2">
                        {(Object.keys(MODE_LABELS) as (keyof typeof MODE_LABELS)[]).map((mode) => (
                            <Button
                                key={mode}
                                type="button"
                                variant={theme.mode === mode ? "primary" : "secondary"}
                                onClick={() => {
                                    save({ ...theme, mode });
                                }}
                            >
                                {MODE_LABELS[mode]}
                            </Button>
                        ))}
                    </div>
                </div>

                <ColorPicker
                    label="Background color"
                    presets={BACKGROUND_PRESETS}
                    value={theme.background}
                    onChange={(background) => {
                        save({ ...theme, background });
                    }}
                />

                <ColorPicker
                    label="Primary color"
                    presets={PRIMARY_PRESETS}
                    value={theme.primary}
                    onChange={(primary) => {
                        save({ ...theme, primary });
                    }}
                />

                <ColorPicker
                    label="Accent color"
                    presets={ACCENT_PRESETS}
                    value={theme.accent}
                    onChange={(accent) => {
                        save({ ...theme, accent });
                    }}
                />

                {updateTheme.isError && <Alert variant="error">{updateTheme.error.message}</Alert>}
            </div>
        </Card>
    );
}
