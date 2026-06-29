// src/lib/utils/env-validator.ts

interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

export class EnvValidator {
  static validate(): ValidationResult {
    const errors: string[] = [];

    // Validate required environment variables
    if (!process.env.ELEVENLABS_API_KEY) {
      errors.push('ELEVENLABS_API_KEY is required for music generation');
    }

    // GEMINI and REDIS are optional — only log warnings, never block music generation
    if (!process.env.GEMINI_API_KEY) {
      console.warn('[EnvValidator] GEMINI_API_KEY not set — audio analysis disabled');
    }
    if (!process.env.REDIS_URL) {
      console.warn('[EnvValidator] REDIS_URL not set — using in-memory fallback cache');
    }

    // Validate API key formats (basic check)
    if (process.env.ELEVENLABS_API_KEY && !this.isValidApiKey(process.env.ELEVENLABS_API_KEY)) {
      errors.push('ELEVENLABS_API_KEY format appears invalid');
    }

    if (process.env.GEMINI_API_KEY && !this.isValidApiKey(process.env.GEMINI_API_KEY)) {
      errors.push('GEMINI_API_KEY format appears invalid');
    }

    // Validate Redis URL format (basic check)
    if (process.env.REDIS_URL && !this.isValidRedisUrl(process.env.REDIS_URL)) {
      errors.push('REDIS_URL format appears invalid');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  private static isValidApiKey(key: string): boolean {
    // Basic API key validation - check if it's a non-empty string
    // API keys are typically long alphanumeric strings
    return typeof key === 'string' && key.length > 10;
  }

  private static isValidRedisUrl(url: string): boolean {
    // Basic Redis URL validation
    try {
      new URL(url);
      return url.startsWith('redis://') || url.startsWith('rediss://');
    } catch {
      return false;
    }
  }

  static validateAndLog(): ValidationResult {
    const result = this.validate();

    if (!result.isValid) {
      console.error('Environment validation failed:');
      result.errors.forEach(error => console.error(`  - ${error}`));
    } else {
      console.log('Environment validation passed');
    }

    return result;
  }
}