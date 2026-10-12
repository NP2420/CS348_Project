import { z } from "zod";

const envSchema = z.object({
    // Application Env & Server Settings
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),

    PORT: z.coerce.number().int().positive().default(3000),

    // Number of reverse-proxy hops in front of this process that are trusted
    // to set X-Forwarded-For honestly. 0 (default) means "no proxy", the
    // socket's own address is used, and X-Forwarded-For is ignored, so it
    // can't be spoofed to bypass IP-keyed rate limiting. Only raise this once
    // a real deployment's proxy topology is known.
    TRUST_PROXY_HOPS: z.coerce.number().int().nonnegative().default(0),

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

    // Used to build links sent in verification emails.
    FRONTEND_URL: z.url(),

    EMAIL_VERIFICATION_TTL_MS: z.coerce
        .number()
        .int()
        .positive()
        .default(1000 * 60 * 60 * 24),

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

    RESEND_VERIFICATION_RATE_LIMIT: z.coerce.number().int().positive().default(3),
    RESEND_VERIFICATION_RATE_WINDOW_MS: z.coerce
        .number()
        .int()
        .positive()
        .default(1000 * 60 * 15),

    ACCOUNT_SECURITY_RATE_LIMIT: z.coerce.number().int().positive().default(5),
    ACCOUNT_SECURITY_RATE_WINDOW_MS: z.coerce
        .number()
        .int()
        .positive()
        .default(1000 * 60 * 15),

    FORGOT_PASSWORD_RATE_LIMIT: z.coerce.number().int().positive().default(3),
    FORGOT_PASSWORD_RATE_WINDOW_MS: z.coerce
        .number()
        .int()
        .positive()
        .default(1000 * 60 * 15),

    // Logging Configs
    LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace"]).default("info"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
    console.error("Invalid environment configuration:", z.flattenError(parsed.error).fieldErrors);
    process.exit(1);
}

const env = parsed.data;

// Mirrors the `users.timezone` column default. Used when registration omits
// (or sends an invalid) client-detected timezone. Must be a canonical zone
// name from Intl.supportedValuesOf("timeZone"), that's what isValidTimeZone
// checks against on every later profile edit, and it excludes tzdata's
// legacy aliases (e.g. "America/Indiana/Indianapolis" is one; this isn't).
export const DEFAULT_TIMEZONE = "America/Indianapolis";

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

    frontendUrl: env.FRONTEND_URL,

    emailVerification: {
        ttlMs: env.EMAIL_VERIFICATION_TTL_MS,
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
        resendVerification: {
            limit: env.RESEND_VERIFICATION_RATE_LIMIT,
            windowMs: env.RESEND_VERIFICATION_RATE_WINDOW_MS,
        },
        accountSecurity: {
            limit: env.ACCOUNT_SECURITY_RATE_LIMIT,
            windowMs: env.ACCOUNT_SECURITY_RATE_WINDOW_MS,
        },
        forgotPassword: {
            limit: env.FORGOT_PASSWORD_RATE_LIMIT,
            windowMs: env.FORGOT_PASSWORD_RATE_WINDOW_MS,
        },
    },

    logLevel: env.LOG_LEVEL,
} as const;
