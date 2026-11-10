export type UserRecord = {
    userId: string;
    name: string;
    email: string;
    passwordHash: string;
    createdAt: Date;
};

export type PublicUser = {
    userId: string;
    name: string;
    email: string;
    createdAt: Date;
};
