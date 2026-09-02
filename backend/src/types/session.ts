export type SessionRecord = {
    tokenHash: string;
    userId: number;
    expiresAt: Date;
    createdAt: Date;
    revokedAt: Date | null;
};