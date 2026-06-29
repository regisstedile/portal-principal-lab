import { z } from 'zod';

const isServer = typeof window === 'undefined';

const envSchema = z.object({
    // Server-side keys (only required on server)
    ELEVENLABS_API_KEY: isServer
        ? z.string().min(1, 'ELEVENLABS_API_KEY is required for music generation')
        : z.string().optional(),
    OPENAI_API_KEY: isServer
        ? z.string().min(1, 'OPENAI_API_KEY is required for script generation')
        : z.string().optional(),
    GEMINI_API_KEY: isServer
        ? z.string().min(1, 'GEMINI_API_KEY is required for audio analysis')
        : z.string().optional(),

    // Optional Configuration
    REDIS_URL: z.string().optional(),
    NEXT_PUBLIC_SITE_URL: z.string().url().optional().default('http://localhost:3000'),

    // Node Environment
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
});

const processEnv = {
    ELEVENLABS_API_KEY: process.env.ELEVENLABS_API_KEY,
    OPENAI_API_KEY: process.env.OPENAI_API_KEY,
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    REDIS_URL: process.env.REDIS_URL,
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
    NODE_ENV: process.env.NODE_ENV,
};

// Validate environment variables
const parsed = envSchema.safeParse(processEnv);

if (!parsed.success) {
    console.error('❌ Invalid environment variables:');
    Object.entries(parsed.error.flatten().fieldErrors).forEach(([key, errors]) => {
        console.error(`  - ${key}: ${errors?.join(', ')}`);
    });

    // Only throw in production server-side to prevent build failures
    if (isServer && process.env.NODE_ENV === 'production') {
        throw new Error('Invalid environment variables');
    }
}

export const env = parsed.success ? parsed.data : processEnv as z.infer<typeof envSchema>;
