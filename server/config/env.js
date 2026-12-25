const { z } = require('zod');

const envSchema = z.object({
  PORT: z.string().default('5000'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  MONGO_URI: z.string().optional(),
  JWT_SECRET: z.string().optional(),
  JWT_EXPIRES_IN: z.string().default('7d'),
  CLIENT_URL: z.string().default('http://localhost:5173'),
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().trim().min(1).default('gemini-2.5-flash'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Invalid environment variables:');
  parsed.error.issues.forEach((issue) => {
    console.error(`  - ${issue.path.join('.')}: ${issue.message}`);
  });
  process.exit(1);
}

const { data } = parsed;

if (!data.MONGO_URI) {
  console.warn('⚠️  MONGO_URI not set — database connection will be skipped');
}
if (!data.JWT_SECRET) {
  console.warn('⚠️  JWT_SECRET not set — authentication will not work');
}
if (!data.GEMINI_API_KEY) {
  console.warn('⚠️  GEMINI_API_KEY not set — AI features will not work');
}

module.exports = { env: data };
