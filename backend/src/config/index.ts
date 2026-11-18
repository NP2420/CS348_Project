import { z } from "zod";

const envSchema = z
    .object({
        // Server
        NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
        PORT: z.coerce.number().int().positive().default(3000),

        // Where the frontend is served; links in emails point here.
        APP_URL: z.url().default("http://localhost:5173"),

        // Reverse Proxy (0 = direct client connections)
        TRUST_PROXY_HOPS: z.coerce.number().int().min(0).default(0),

        // Database Connection & Pool
        DATABASE_URL: z.url(),
        DB_POOL_MAX: z.coerce.number().int().positive().default(10),
        DB_IDLE_TIMEOUT_MS: z.coerce.number().int().positive().default(30000),
        DB_CONNECTION_TIMEOUT_MS: z.coerce.number().int().positive().default(5000),

        // Session
        SESSION_TTL_MS: z.coerce
            .number()
            .int()
            .positive()
            .max(1000 * 60 * 60 * 24 * 30)
            .default(1000 * 60 * 60 * 24 * 7),

        // Rate Limit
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
        // Requests that send an email, per IP + email.
        EMAIL_RATE_LIMIT: z.coerce.number().int().positive().default(3),
        EMAIL_RATE_WINDOW_MS: z.coerce
            .number()
            .int()
            .positive()
            .default(1000 * 60 * 15),
        GLOBAL_RATE_LIMIT: z.coerce.number().int().positive().default(300),
        GLOBAL_RATE_WINDOW_MS: z.coerce
            .number()
            .int()
            .positive()
            .default(1000 * 60 * 15),

        // Email. Without a key, development prints emails to the log instead of sending them.
        RESEND_API_KEY: z.string().startsWith("re_").optional(),
        // e.g. "Planner <no-reply@your-domain.com>", on a domain verified in Resend.
        EMAIL_FROM: z.string().min(1).optional(),

        // Logging
        LOG_LEVEL: z
            .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
            .default("info"),
    })
    // Production must really send email, since accounts are finished from an emailed link.
    .superRefine((env, ctx) => {
        if (env.NODE_ENV !== "production") {
            return;
        }

        if (env.RESEND_API_KEY === undefined) {
            ctx.addIssue({
                code: "custom",
                path: ["RESEND_API_KEY"],
                message: "Required in production",
            });
        }

        if (env.EMAIL_FROM === undefined) {
            ctx.addIssue({
                code: "custom",
                path: ["EMAIL_FROM"],
                message: "Required in production, on your verified domain",
            });
        }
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
    appUrl: env.APP_URL.replace(/\/+$/, ""),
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
        email: {
            limit: env.EMAIL_RATE_LIMIT,
            windowMs: env.EMAIL_RATE_WINDOW_MS,
        },
        global: {
            limit: env.GLOBAL_RATE_LIMIT,
            windowMs: env.GLOBAL_RATE_WINDOW_MS,
        },
    },

    email: {
        resendApiKey: env.RESEND_API_KEY ?? null,
        // Resend's test sender, which only delivers to the address of your own Resend account.
        from: env.EMAIL_FROM ?? "Planner <onboarding@resend.dev>",
    },

    logLevel: env.LOG_LEVEL,
} as const;
