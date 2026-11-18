export type UserRecord = {
    userId: string;
    name: string;
    email: string;
    passwordHash: string | null;
    emailVerifiedAt: Date | null;
    createdAt: Date;
};

export type PublicUser = {
    userId: string;
    name: string;
    email: string;
    createdAt: Date;
};
