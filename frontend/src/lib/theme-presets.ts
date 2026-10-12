export type ThemePreset = { name: string; hex: string };

export const PRIMARY_PRESETS: ThemePreset[] = [
    { name: "Teal", hex: "#1F5F5B" },
    { name: "Indigo", hex: "#4338CA" },
    { name: "Rose", hex: "#B91C4A" },
    { name: "Forest", hex: "#166534" },
    { name: "Slate", hex: "#334155" },
    { name: "Plum", hex: "#7C3AED" },
];

export const ACCENT_PRESETS: ThemePreset[] = [
    { name: "Amber", hex: "#D98E3B" },
    { name: "Coral", hex: "#E0674B" },
    { name: "Gold", hex: "#C99A2E" },
    { name: "Sky", hex: "#2F8FBF" },
    { name: "Berry", hex: "#B2447A" },
    { name: "Lime", hex: "#5A8F3C" },
];

export const BACKGROUND_PRESETS: ThemePreset[] = [
    { name: "Paper", hex: "#F3F6F4" },
    { name: "Cream", hex: "#FAF6EC" },
    { name: "Blush", hex: "#FBEFEF" },
    { name: "Midnight", hex: "#141A18" },
    { name: "Slate", hex: "#1B2430" },
    { name: "Ink", hex: "#0D1117" },
];
