export type UserRecord = {
    userId: number;
    name: string;
    email: string;
    passwordHash: string;
    createdAt: Date;
};

export type PublicUser = {
    userId: number;
    name: string;
    email: string;
    createdAt: Date;
};