import { useRef } from "react";
import type { UserTheme } from "shared";

import { Alert } from "../ui/Alert.js";
import { Card } from "../ui/Card.js";
import { useUpdateTheme } from "../../hooks/auth/useAuth.js";
import { applyTheme } from "../../lib/theme.js";
import { ACCENT_PRESETS, BACKGROUND_PRESETS, PRIMARY_PRESETS } from "../../lib/theme-presets.js";
import { ColorPicker } from "./ColorPicker.js";

const MODE_OPTIONS = [
    { value: "system", label: "System" },
    { value: "light", label: "Light" },
    { value: "dark", label: "Dark" },
] as const;

const DEFAULT_CUSTOM_BACKGROUND = BACKGROUND_PRESETS[0]?.hex ?? "#F3F6F4";
const SAVE_DEBOUNCE_MS = 300;

const SEGMENT_BASE_CLASSES =
    "px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-paper";

export function ThemeSection({ theme }: { theme: UserTheme }) {
    const updateTheme = useUpdateTheme();
    const isCustomBackground = theme.background !== null;
    const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    function save(patch: Partial<UserTheme>) {
        updateTheme.mutate(patch);
    }

    function saveDebounced(patch: Partial<UserTheme>) {
        applyTheme({ ...theme, ...patch });

        if (saveTimeoutRef.current) {
            clearTimeout(saveTimeoutRef.current);
        }

        saveTimeoutRef.current = setTimeout(() => {
            updateTheme.mutate(patch);
        }, SAVE_DEBOUNCE_MS);
    }

    function selectMode(mode: UserTheme["mode"]) {
        save({ mode, background: null });
    }

    function selectCustom() {
        if (!isCustomBackground) {
            save({ background: DEFAULT_CUSTOM_BACKGROUND });
        }
    }

    return (
        <Card title="Appearance" description="Changes apply immediately and sync to your account.">
            <div className="flex flex-col gap-6">
                <div>
                    <p className="mb-2 text-sm font-medium text-ink">Mode</p>
                    <div className="inline-flex overflow-hidden rounded-lg border border-border">
                        {MODE_OPTIONS.map((option, index) => {
                            const isActive = !isCustomBackground && theme.mode === option.value;

                            return (
                                <button
                                    key={option.value}
                                    type="button"
                                    aria-pressed={isActive}
                                    onClick={() => {
                                        selectMode(option.value);
                                    }}
                                    className={`${SEGMENT_BASE_CLASSES} ${index > 0 ? "border-l border-border" : ""} ${
                                        isActive
                                            ? "bg-primary text-paper"
                                            : "bg-transparent text-ink hover:bg-ink/5"
                                    }`}
                                >
                                    {option.label}
                                </button>
                            );
                        })}

                        <button
                            type="button"
                            aria-pressed={isCustomBackground}
                            onClick={selectCustom}
                            className={`border-l border-border ${SEGMENT_BASE_CLASSES} ${
                                isCustomBackground
                                    ? "bg-primary text-paper"
                                    : "bg-transparent text-ink hover:bg-ink/5"
                            }`}
                        >
                            Custom
                        </button>
                    </div>
                </div>

                {isCustomBackground && (
                    <ColorPicker
                        label="Background color"
                        presets={BACKGROUND_PRESETS}
                        value={theme.background}
                        allowDefault={false}
                        onChange={(background) => {
                            saveDebounced({ background });
                        }}
                    />
                )}

                <ColorPicker
                    label="Primary color"
                    presets={PRIMARY_PRESETS}
                    value={theme.primary}
                    onChange={(primary) => {
                        saveDebounced({ primary });
                    }}
                />

                <ColorPicker
                    label="Accent color"
                    presets={ACCENT_PRESETS}
                    value={theme.accent}
                    onChange={(accent) => {
                        saveDebounced({ accent });
                    }}
                />

                {updateTheme.isError && <Alert variant="error">{updateTheme.error.message}</Alert>}
            </div>
        </Card>
    );
}
