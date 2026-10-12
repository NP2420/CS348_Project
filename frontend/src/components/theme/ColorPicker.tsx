import type { ThemePreset } from "../../lib/theme-presets.js";

type ColorPickerProps = {
    label: string;
    presets: ThemePreset[];
    value: string | null;
    onChange: (hex: string | null) => void;
};

export function ColorPicker({ label, presets, value, onChange }: ColorPickerProps) {
    return (
        <div>
            <p className="mb-2 text-sm font-medium text-ink">{label}</p>
            <div className="flex flex-wrap items-center gap-2">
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

                <input
                    type="color"
                    aria-label={`Custom ${label.toLowerCase()}`}
                    title="Custom color"
                    value={value ?? "#888888"}
                    onChange={(event) => {
                        onChange(event.target.value);
                    }}
                    className="size-8 cursor-pointer rounded-full border-2 border-border bg-transparent p-0"
                />
            </div>
        </div>
    );
}
