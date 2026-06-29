import { NextRequest, NextResponse } from 'next/server';

const rateLimit = new Map<string, { count: number; resetAt: number }>();

function isPrivateHostname(hostname: string) {
  const value = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (value === 'localhost' || value === '::1' || value.endsWith('.local')) return true;
  if (/^127\./.test(value) || /^10\./.test(value) || /^192\.168\./.test(value)) return true;
  const match = value.match(/^172\.(\d+)\./);
  return Boolean(match && Number(match[1]) >= 16 && Number(match[1]) <= 31);
}

export function guardLocalApi(request: NextRequest) {
  if (!isPrivateHostname(request.nextUrl.hostname)) {
    return NextResponse.json({ error: 'Este recurso esta disponivel apenas na rede local' }, { status: 403 });
  }

  const origin = request.headers.get('origin');
  if (origin) {
    try {
      if (new URL(origin).host !== request.nextUrl.host) {
        return NextResponse.json({ error: 'Origem nao autorizada' }, { status: 403 });
      }
    } catch {
      return NextResponse.json({ error: 'Origem invalida' }, { status: 403 });
    }
  }

  if (request.headers.get('sec-fetch-site') === 'cross-site') {
    return NextResponse.json({ error: 'Requisicao cross-site bloqueada' }, { status: 403 });
  }
  return null;
}

export function applyLocalRateLimit(request: NextRequest, limit = 10, windowMs = 10 * 60 * 1000) {
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  const key = forwarded || request.headers.get('x-real-ip') || request.nextUrl.hostname;
  const now = Date.now();
  const current = rateLimit.get(key);
  if (!current || now >= current.resetAt) {
    rateLimit.set(key, { count: 1, resetAt: now + windowMs });
    return null;
  }
  if (current.count >= limit) {
    return NextResponse.json({ error: 'Limite temporario de geracoes atingido' }, {
      status: 429,
      headers: { 'Retry-After': String(Math.ceil((current.resetAt - now) / 1000)) },
    });
  }
  current.count += 1;
  return null;
}
