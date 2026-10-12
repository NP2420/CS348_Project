type Hsl = { h: number; s: number; l: number };

function hexToHsl(hex: string): Hsl {
    const r = parseInt(hex.slice(1, 3), 16) / 255;
    const g = parseInt(hex.slice(3, 5), 16) / 255;
    const b = parseInt(hex.slice(5, 7), 16) / 255;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const l = (max + min) / 2;

    if (max === min) {
        return { h: 0, s: 0, l: l * 100 };
    }

    const d = max - min;
    const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);

    let h: number;
    if (max === r) {
        h = ((g - b) / d) % 6;
    } else if (max === g) {
        h = (b - r) / d + 2;
    } else {
        h = (r - g) / d + 4;
    }
    h *= 60;
    if (h < 0) {
        h += 360;
    }

    return { h, s: s * 100, l: l * 100 };
}

function hslToHex({ h, s, l }: Hsl): string {
    const sNorm = s / 100;
    const lNorm = l / 100;
    const c = (1 - Math.abs(2 * lNorm - 1)) * sNorm;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = lNorm - c / 2;

    let r = 0;
    let g = 0;
    let b = 0;

    if (h < 60) {
        [r, g, b] = [c, x, 0];
    } else if (h < 120) {
        [r, g, b] = [x, c, 0];
    } else if (h < 180) {
        [r, g, b] = [0, c, x];
    } else if (h < 240) {
        [r, g, b] = [0, x, c];
    } else if (h < 300) {
        [r, g, b] = [x, 0, c];
    } else {
        [r, g, b] = [c, 0, x];
    }

    const toHex = (v: number) =>
        Math.round((v + m) * 255)
            .toString(16)
            .padStart(2, "0");

    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

// WCAG relative luminance (gamma-corrected), 0 (black) to 1 (white).
export function relativeLuminance(hex: string): number {
    const channel = (v: number) => {
        const srgb = v / 255;
        return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
    };

    const r = channel(parseInt(hex.slice(1, 3), 16));
    const g = channel(parseInt(hex.slice(3, 5), 16));
    const b = channel(parseInt(hex.slice(5, 7), 16));

    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

const DARK_BACKGROUND_LUMINANCE_THRESHOLD = 0.4;

export function isDarkBackground(hex: string): boolean {
    return relativeLuminance(hex) < DARK_BACKGROUND_LUMINANCE_THRESHOLD;
}

export type EffectiveMode = "light" | "dark";

export function deriveStrongVariant(hex: string, mode: EffectiveMode): string {
    const hsl = hexToHsl(hex);
    const l = mode === "dark" ? hsl.l + (100 - hsl.l) * 0.4 : hsl.l * 0.65;

    return hslToHex({ ...hsl, l });
}
