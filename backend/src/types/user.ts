import type { ThemeMode } from "./user-settings.js";

export type UserRecord = {
    userId: string;
    name: string;
    email: string;
    passwordHash: string | null;
    timezone: string;
    createdAt: Date;
    updatedAt: Date;
    emailVerifiedAt: Date | null;
};

export type PublicUser = {
    userId: string;
    name: string;
    email: string;
    timezone: string;
    theme: {
        mode: ThemeMode;
        primary: string | null;
        accent: string | null;
        background: string | null;
    };
    createdAt: Date;
    updatedAt: Date;
};
