export type SessionRecord = {
    tokenHash: string;
    userId: string;
    expiresAt: Date;
    createdAt: Date;
    revokedAt: Date | null;
};
