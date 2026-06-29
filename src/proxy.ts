import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { RATE_LIMIT_CONFIG } from '@/lib/config';

// Simple in-memory rate limiter (production: use Redis)
// Map<IP, { count, resetAt }>
const rateLimit = new Map<string, { count: number; resetAt: number }>();

export function proxy(request: NextRequest) {
    const response = NextResponse.next();

    // Security headers (Applied globally)
    response.headers.set('X-Content-Type-Options', 'nosniff');
    response.headers.set('X-Frame-Options', 'DENY');
    response.headers.set('X-XSS-Protection', '1; mode=block');
    response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');

    // Only apply rate limiting to music API routes
    if (request.nextUrl.pathname.startsWith('/api/music')) {
        // Secure IP extraction
        const forwarded = request.headers.get('x-forwarded-for');
        const ip = forwarded ? (forwarded.split(',')[0] || 'unknown').trim() : 'unknown';

        const now = Date.now();
        const record = rateLimit.get(ip);

        // Clean up expired record or create new one
        if (!record || now > record.resetAt) {
            rateLimit.set(ip, { count: 1, resetAt: now + RATE_LIMIT_CONFIG.WINDOW_MS });
            return response;
        }

        // Check limit
        if (record.count >= RATE_LIMIT_CONFIG.MAX_REQUESTS) {
            return NextResponse.json(
                { error: 'Too many requests. Please try again later.' },
                { status: 429 }
            );
        }

        // Increment count
        record.count++;
    }

    return response;
}

export const config = {
    matcher: [
        /*
         * Match all request paths except for the ones starting with:
         * - _next/static (static files)
         * - _next/image (image optimization files)
         * - favicon.ico (favicon file)
         */
        '/((?!_next/static|_next/image|favicon.ico).*)',
    ],
};
