declare global {
    namespace Express {
        interface Request {
            id?: string;
            userId?: number;
            sessionTokenHash?: string;
        }
    }
}

export {};