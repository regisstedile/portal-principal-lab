import { env } from './env';

export const MUSIC_GENERATION_CONFIG = {
    MAX_PROMPT_LENGTH: 5000,
    MIN_PROMPT_LENGTH: 10,
    MAX_DURATION_SECONDS: 300,
    MIN_DURATION_SECONDS: 3,
    DEFAULT_DURATION_SECONDS: 180,
};

export const CACHE_CONFIG = {
    PLAN_TTL_MS: 60 * 60 * 1000, // 1 hour
    MAX_CACHE_SIZE: 100, // Placeholder for future implementation
};

export const RATE_LIMIT_CONFIG = {
    WINDOW_MS: 15 * 60 * 1000, // 15 minutes
    MAX_REQUESTS: 10,
};

export const API_CONFIG = {
    ELEVENLABS_BASE_URL: 'https://api.elevenlabs.io/v1',
};
