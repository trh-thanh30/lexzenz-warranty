import { z } from 'zod';

// define the environment variables schema
export const envSchema = z
  .object({
    // Environment
    NODE_ENV: z
      .enum(['development', 'test', 'production'])
      .default('development'),

    // Application
    APP_NAME: z.string().default('nest-basic-prisma'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    MILLISECONDS_PER_DAY: z.coerce.number().int().positive().default(86400000),
    PUBLIC_API_URL: z.string().url().optional(),
    ADMIN_URL: z.string().url().optional(),
    CLIENT_WARRANTY_ACTIVATION_URL: z.string().trim().url().optional(),
    CLIENT_WARRANTY_LOOKUP_URL: z.string().trim().url().optional(),
    CLIENT_WARRANTY_TRACKING_URL: z.string().trim().url().optional(),
    PDF_RENDERER_URL: z.string().url().optional(),
    PUPPETEER_EXECUTABLE_PATH: z.string().optional(),
    PDF_RENDER_TIMEOUT_MS: z.coerce.number().int().positive().default(45000),
    PDF_MAX_BODY_BYTES: z.coerce.number().int().positive().default(10485760),
    SENTRY_DSN: z.string().optional(),

    // Database
    DB_HOST: z.string().default('localhost'),
    DB_PORT: z.coerce.number().int().min(1).max(65535).default(5432),
    DB_USER: z.string().default('postgres'),
    DB_PASSWORD: z.string().default('postgres'),
    DB_NAME: z.string().default('app'),
    DB_SCHEMA: z.string().default('public'),

    // Database URL (will be validated but can be constructed from above)
    DATABASE_URL: z.string(),

    // Docker Database Config (optional, used by docker-compose)
    POSTGRES_USER: z.string().optional(),
    POSTGRES_PASSWORD: z.string().optional(),
    POSTGRES_DB: z.string().optional(),

    // Docker Ports (optional, used by docker-compose)
    DEV_DB_PORT: z.coerce.number().int().min(1).max(65535).optional(),
    PROD_DB_PORT: z.coerce.number().int().min(1).max(65535).optional(),

    // Jobs
    TZ: z.string().default('Asia/Ho_Chi_Minh'),
    EXAMPLE_CRON: z.string().default('0 2 * * *'), // every day at 2:00 AM
    EXAMPLE_JOB_ENABLED: z.coerce.boolean().default(true),
    EXAMPLE_JOB_BATCH_SIZE: z.coerce.number().int().positive().default(500),
    WARRANTY_CERTIFICATE_CLEANUP_CRON: z.string().default('0 3 * * 0'),
    WARRANTY_CERTIFICATE_CLEANUP_ENABLED: z.coerce.boolean().default(false),
    WARRANTY_CERTIFICATE_CLEANUP_DRY_RUN: z.coerce.boolean().default(true),
    WARRANTY_CERTIFICATE_ORPHAN_RETENTION_DAYS: z.coerce
      .number()
      .int()
      .positive()
      .default(30),
    STORAGE_USAGE_MONITOR_CRON: z.string().default('0 4 * * *'),
    STORAGE_USAGE_MONITOR_ENABLED: z.coerce.boolean().default(false),
    ACTIVATION_CODE_EXPIRY_CRON: z.string().default('0 * * * *'),
    ACTIVATION_CODE_EXPIRY_ENABLED: z.coerce.boolean().default(true),
    ACTIVATION_CODE_EXPIRY_BATCH_SIZE: z.coerce
      .number()
      .int()
      .positive()
      .max(10000)
      .default(500),

    // Health Check Configuration
    HEALTH_ENDPOINTS_ENABLED: z.coerce.boolean().default(false),

    // Security & Monitoring
    JWT_ACCESS_SECRET: z.string(),
    JWT_REFRESH_SECRET: z.string(),
    JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
    JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
    JWT_SECRET: z.string(),
    JWT_EXPIRES_IN: z.string().default('24h'),
    ACTIVATION_CODE_SECRET: z.string().min(32).optional(),
    ACTIVATION_CODE_ALGORITHM: z.enum(['aes-256-gcm']).default('aes-256-gcm'),
    ACTIVATION_CODE_IV_BYTES: z.coerce
      .number()
      .int()
      .min(12)
      .max(32)
      .default(12),
    ACTIVATION_CODE_MIN_BATCH_QUANTITY: z.coerce
      .number()
      .int()
      .min(1)
      .max(1000)
      .default(50),
    ACTIVATION_CODE_MAX_BATCH_QUANTITY: z.coerce
      .number()
      .int()
      .min(1)
      .max(1000)
      .default(1000),
    ACTIVATION_CODE_CREATE_ATTEMPTS: z.coerce
      .number()
      .int()
      .min(1)
      .max(10)
      .default(3),
    ACTIVATION_CODE_PRINT_CONCURRENCY: z.coerce
      .number()
      .int()
      .min(1)
      .max(8)
      .default(2),
    ACTIVATION_LABEL_TEMPLATE_VERSION: z.coerce
      .number()
      .int()
      .positive()
      .default(2),
    REQUEST_CERTIFICATE_TEMPLATE_VERSION: z.coerce
      .number()
      .int()
      .positive()
      .default(1),
    ACTIVATION_CODE_PRINT_QUEUE_SIZE: z.coerce
      .number()
      .int()
      .min(1)
      .max(1000)
      .default(8),
    ACTIVATION_CODE_PRINT_ATTEMPTS: z.coerce
      .number()
      .int()
      .min(1)
      .max(10)
      .default(3),
    ACTIVATION_CODE_PRINT_BACKOFF_MS: z.coerce
      .number()
      .int()
      .min(100)
      .max(300000)
      .default(5000),
    ACTIVATION_CODE_PRINT_COMPLETED_RETENTION_SECONDS: z.coerce
      .number()
      .int()
      .min(60)
      .default(3600),
    ACTIVATION_CODE_PRINT_FAILED_RETENTION_SECONDS: z.coerce
      .number()
      .int()
      .min(60)
      .default(86400),

    // Email Configuration
    SMTP_HOST: z.string().default('smtp.gmail.com'),
    SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(587),
    SMTP_SECURE: z.coerce.boolean().default(false),
    SMTP_USER: z.string(),
    SMTP_PASS: z.string(),
    EMAIL_FROM: z.string(),
    EMAIL_BRAND_LOGO_URL: z.string().url().optional(),
    EMAIL_TEMPLATES_PATH: z.string().default('src/modules/email/templates'),

    // Redis Configuration
    REDIS_URL: z.string(),
    REDIS_HOST: z.string().default('localhost'),
    REDIS_PORT: z.coerce.number().int().min(1).max(65535).optional(),
    REDIS_DEV_PORT: z.coerce.number().int().min(1).max(65535).default(6379),
    REDIS_PASSWORD: z.string().default(''),

    // File Upload Configuration
    UPLOAD_DEST: z.string().default('./uploads'),
    MAX_FILE_SIZE: z.coerce.number().int().positive().default(10485760),

    // Logging Configuration
    LOG_LEVEL: z.string().default('info'),
    LOG_FILE_MAX_SIZE: z.string().default('10m'),
    LOG_FILE_MAX_FILES: z.coerce.number().int().positive().default(5),

    // Rate Limiting
    RATE_LIMIT_TTL: z.coerce.number().int().positive().default(60),
    RATE_LIMIT_MAX: z.coerce.number().int().positive().default(100),
    PUBLIC_SUBMISSION_DAILY_WINDOW_SECONDS: z.coerce
      .number()
      .int()
      .positive()
      .default(86400),
    PUBLIC_SUBMISSION_DAILY_IP_LIMIT: z.coerce
      .number()
      .int()
      .positive()
      .default(20),
    PUBLIC_SUBMISSION_DAILY_PHONE_LIMIT: z.coerce
      .number()
      .int()
      .positive()
      .default(5),
    PUBLIC_SUBMISSION_DAILY_CODE_LIMIT: z.coerce
      .number()
      .int()
      .positive()
      .default(3),
    TURNSTILE_SECRET_KEY: z.string().optional(),
    TRUST_PROXY_HOPS: z.coerce.number().int().min(0).default(0),

    // CORS Configuration
    CORS_ORIGINS: z
      .string()
      .default(
        'http://localhost:4100,http://localhost:4101,http://localhost:4102',
      ),

    // Security
    BCRYPT_ROUNDS: z.coerce.number().int().min(1).max(20).default(12),

    // Monitoring
    PROMETHEUS_ENABLED: z.coerce.boolean().default(false),
    METRICS_PORT: z.coerce.number().int().min(1).max(65535).default(9090),
    CI_TELEGRAM_BOT_TOKEN: z.string().optional(),
    CI_TELEGRAM_CHAT_ID: z.string().optional(),

    // Storage Configuration
    STORAGE_DRIVER: z.enum(['local', 'minio']).default('local'),
    STORAGE_ROOT_DIR: z.string().default('/app/storage'),
    STORAGE_PUBLIC_DIR_NAME: z.string().default('public'),
    STORAGE_PRIVATE_DIR_NAME: z.string().default('private'),
    STORAGE_TEMP_DIR_NAME: z.string().default('temp'),
    STORAGE_CAPACITY_BYTES: z.coerce.number().int().positive().optional(),
    MINIO_ENDPOINT: z.string().default('minio'),
    MINIO_PORT: z.coerce.number().int().min(1).max(65535).default(9000),
    MINIO_USE_SSL: z.coerce.boolean().default(false),
    MINIO_REGION: z.string().default('us-east-1'),
    MINIO_ACCESS_KEY: z.string().optional(),
    MINIO_SECRET_KEY: z.string().optional(),
    MINIO_BUCKET_PUBLIC: z.string().default('warranty-management-base-public'),
    MINIO_BUCKET_PRIVATE: z
      .string()
      .default('warranty-management-base-private'),
    MINIO_BUCKET_TEMP: z.string().default('warranty-management-base-temp'),
    MINIO_TEMP_RETENTION_DAYS: z.coerce.number().int().positive().default(7),

    // CDN / Public Access
    ASSET_CDN_URL: z.string().default('http://localhost:4100/cdn'),

    // File Upload Limits
    ASSET_MAX_FILE_SIZE: z.coerce.number().int().positive().default(10485760), // 10 MB
    ASSET_ALLOWED_MIME_TYPES: z
      .string()
      .default(
        'image/jpeg,image/png,image/gif,image/webp,image/svg+xml,video/mp4,video/quicktime,audio/mpeg,audio/wav,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      ),
    // Cookie Configuration
    COOKIE_DOMAIN: z.string().default('localhost'),
    COOKIE_SECURE: z.coerce.boolean().default(false),
    COOKIE_HTTP_ONLY: z.coerce.boolean().default(true),
    COOKIE_MAX_AGE: z.coerce.number().int().positive().default(604800000),
    COOKIE_PATH: z.string().default('/'),

    // Client Configuration
    POSTCODES_API: z.string().default('https://api.postcodes.io'),

    // Geoapify forward geocoding
    GEOAPIFY_API_KEY: z.string().optional(),
    GEOAPIFY_API_BASE_URL: z
      .string()
      .url()
      .default('https://api.geoapify.com/v1'),
    GEOAPIFY_TIMEOUT_MS: z.coerce.number().int().positive().default(5000),
    GEOAPIFY_CACHE_TTL_SECONDS: z.coerce
      .number()
      .int()
      .positive()
      .default(2592000),
    GEOAPIFY_MAX_RESULTS: z.coerce.number().int().min(1).max(10).default(5),

    // Vietnam Provinces Open API v2
    VIETNAM_PROVINCES_ENABLED: z.coerce.boolean().default(true),
    VIETNAM_PROVINCES_API_BASE_URL: z
      .string()
      .url()
      .default('https://provinces.open-api.vn/api/v2'),
    VIETNAM_PROVINCES_API_TIMEOUT_MS: z.coerce
      .number()
      .int()
      .positive()
      .default(5000),
    VIETNAM_PROVINCES_CACHE_TTL_SECONDS: z.coerce
      .number()
      .int()
      .positive()
      .default(86400),
  })
  .superRefine((env, ctx) => {
    if (env.STORAGE_DRIVER !== 'minio') {
      return;
    }

    if (!env.MINIO_ACCESS_KEY) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['MINIO_ACCESS_KEY'],
        message: 'MINIO_ACCESS_KEY is required when STORAGE_DRIVER=minio',
      });
    }

    if (!env.MINIO_SECRET_KEY) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['MINIO_SECRET_KEY'],
        message: 'MINIO_SECRET_KEY is required when STORAGE_DRIVER=minio',
      });
    }
  });

// define the environment variables type
export type Env = z.infer<typeof envSchema>;

// validate the environment variables
export function validateEnv(input: Record<string, unknown>): Env {
  // Construct DATABASE_URL if not provided but individual components are
  if (
    !input.DATABASE_URL &&
    input.DB_USER &&
    input.DB_PASSWORD &&
    input.DB_HOST &&
    input.DB_PORT &&
    input.DB_NAME &&
    input.DB_SCHEMA
  ) {
    input.DATABASE_URL = `postgresql://${input.DB_USER as string}:${input.DB_PASSWORD as string}@${input.DB_HOST as string}:${input.DB_PORT as string}/${input.DB_NAME as string}?schema=${input.DB_SCHEMA as string}`;
  }

  // Construct REDIS_URL if not provided but individual components are
  if (
    !input.REDIS_URL &&
    input.REDIS_HOST &&
    (input.REDIS_PORT || input.REDIS_DEV_PORT) &&
    input.REDIS_PASSWORD
  ) {
    input.REDIS_URL = `redis://${input.REDIS_PASSWORD as string}@${input.REDIS_HOST as string}:${(input.REDIS_PORT || input.REDIS_DEV_PORT) as string}`;
  }

  // Parse and validate
  const parsed = envSchema.safeParse(input);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `${i.path.join('.')}: ${i.message}`)
      .join('; ');
    // throw error to nestjs
    console.error('❌ Invalid environment variables:', issues);
    process.exit(1);
  }

  return parsed.data;
}
