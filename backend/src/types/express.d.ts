declare global {
    namespace Express {
        interface Request {
            id?: string;
            userId?: string;
            sessionTokenHash?: string;
        }
    }
}

export {};
