import type { ThemePreset } from "../../lib/theme-presets.js";

type ColorPickerProps = {
    label: string;
    presets: ThemePreset[];
    value: string | null;
    onChange: (hex: string | null) => void;
    allowDefault?: boolean;
};

export function ColorPicker({
    label,
    presets,
    value,
    onChange,
    allowDefault = true,
}: ColorPickerProps) {
    return (
        <div>
            <p className="mb-2 text-sm font-medium text-ink">{label}</p>
            <div className="flex flex-wrap items-center gap-2">
                {allowDefault && (
                    <button
                        type="button"
                        aria-label={`Use the app default ${label.toLowerCase()}`}
                        title="App default"
                        onClick={() => {
                            onChange(null);
                        }}
                        className={`size-8 rounded-full border-2 ${value === null ? "border-ink" : "border-border"}`}
                        style={{
                            backgroundImage:
                                "repeating-linear-gradient(45deg, var(--color-border), var(--color-border) 2px, transparent 2px, transparent 6px)",
                        }}
                    />
                )}

                {presets.map((preset) => (
                    <button
                        key={preset.hex}
                        type="button"
                        aria-label={preset.name}
                        title={preset.name}
                        onClick={() => {
                            onChange(preset.hex);
                        }}
                        className={`size-8 rounded-full border-2 ${value === preset.hex ? "border-ink" : "border-border"}`}
                        style={{ backgroundColor: preset.hex }}
                    />
                ))}

                <div
                    className="size-8 shrink-0 rounded-full p-[2px]"
                    style={{
                        background:
                            "conic-gradient(from 0deg, #B91C4A, #D98E3B, #166534, #2F8FBF, #7C3AED, #B91C4A)",
                    }}
                >
                    <input
                        type="color"
                        aria-label={`Pick any custom ${label.toLowerCase()}`}
                        title="Pick any color"
                        value={value ?? "#888888"}
                        onChange={(event) => {
                            onChange(event.target.value);
                        }}
                        className="color-swatch-input size-full cursor-pointer rounded-full border-0 bg-transparent p-0"
                    />
                </div>
            </div>
        </div>
    );
}
