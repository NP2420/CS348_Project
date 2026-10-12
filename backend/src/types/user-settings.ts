export type ThemeMode = "light" | "dark" | "system";

export type UserSettingsRecord = {
    userId: string;
    themeMode: ThemeMode;
    themePrimary: string | null;
    themeAccent: string | null;
    themeBackground: string | null;
};
