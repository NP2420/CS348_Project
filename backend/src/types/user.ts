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
    createdAt: Date;
    updatedAt: Date;
};
