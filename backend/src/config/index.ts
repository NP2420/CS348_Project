import { z } from "zod";

const envSchema = z.object({
    // Application Env & Server Settings
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),

    PORT: z.coerce.number().int().positive().default(3000),

    // Number of reverse proxies in front of the app (0 = clients connect directly).
    // Express only trusts X-Forwarded-For for this many hops, so clients can't
    // spoof their IP to get around rate limits.
    TRUST_PROXY_HOPS: z.coerce.number().int().min(0).default(0),

    // DB Connection & Pool Settings
    DATABASE_URL: z.url(),

    DB_POOL_MAX: z.coerce.number().int().positive().default(10),
    DB_IDLE_TIMEOUT_MS: z.coerce.number().int().positive().default(30000),
    DB_CONNECTION_TIMEOUT_MS: z.coerce.number().int().positive().default(5000),

    // Session Configs
    SESSION_TTL_MS: z.coerce
        .number()
        .int()
        .positive()
        .default(1000 * 60 * 60 * 24 * 7),

    // Rate Limit Configs
    LOGIN_RATE_LIMIT: z.coerce.number().int().positive().default(5),
    LOGIN_RATE_WINDOW_MS: z.coerce
        .number()
        .int()
        .positive()
        .default(1000 * 60 * 15),

    REGISTER_RATE_LIMIT: z.coerce.number().int().positive().default(10),
    REGISTER_RATE_WINDOW_MS: z.coerce
        .number()
        .int()
        .positive()
        .default(1000 * 60 * 60),

    GLOBAL_RATE_LIMIT: z.coerce.number().int().positive().default(300),
    GLOBAL_RATE_WINDOW_MS: z.coerce
        .number()
        .int()
        .positive()
        .default(1000 * 60 * 15),

    // Logging Configs
    LOG_LEVEL: z
        .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
        .default("info"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
    console.error("Invalid environment configuration:", z.flattenError(parsed.error).fieldErrors);
    process.exit(1);
}

const env = parsed.data;

export const config = {
    env: env.NODE_ENV,
    isProduction: env.NODE_ENV === "production",
    port: env.PORT,
    trustProxyHops: env.TRUST_PROXY_HOPS,

    db: {
        connectionString: env.DATABASE_URL,
        max: env.DB_POOL_MAX,
        idleTimeoutMillis: env.DB_IDLE_TIMEOUT_MS,
        connectionTimeoutMillis: env.DB_CONNECTION_TIMEOUT_MS,
    },

    session: {
        ttlMs: env.SESSION_TTL_MS,
        cookieName: "sid",
    },

    rateLimit: {
        login: {
            limit: env.LOGIN_RATE_LIMIT,
            windowMs: env.LOGIN_RATE_WINDOW_MS,
        },
        register: {
            limit: env.REGISTER_RATE_LIMIT,
            windowMs: env.REGISTER_RATE_WINDOW_MS,
        },
        global: {
            limit: env.GLOBAL_RATE_LIMIT,
            windowMs: env.GLOBAL_RATE_WINDOW_MS,
        },
    },

    logLevel: env.LOG_LEVEL,
} as const;
