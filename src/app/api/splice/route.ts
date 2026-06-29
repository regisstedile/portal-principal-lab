/**
 * Proxy para o GraphQL público do Splice (evita CORS no browser).
 * POST /api/splice  body: { operationName, variables, query }
 */
import { NextRequest, NextResponse } from 'next/server';
import { guardLocalApi } from '@/lib/local-api';
import fs from 'fs';
import path from 'path';

const SPLICE_GQL   = 'https://surfaces-graphql.splice.com/graphql';
const TOKEN_FILE   = path.join(process.cwd(), '.splice-token');

function readFileToken(): string {
  try { return fs.readFileSync(TOKEN_FILE, 'utf8').trim(); }
  catch { return ''; }
}

export async function POST(req: NextRequest) {
  const blocked = guardLocalApi(req);
  if (blocked) return blocked;

  let body: unknown;
  try { body = await req.json(); }
  catch { return NextResponse.json({ error: 'invalid json' }, { status: 400 }); }

  // Header token takes priority; fall back to .splice-token file
  const token = req.headers.get('x-splice-token') || readFileToken();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'User-Agent':   'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    'Origin':       'https://splice.com',
    'Referer':      'https://splice.com/',
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  try {
    const upstream = await fetch(SPLICE_GQL, {
      method:  'POST',
      headers,
      body:    JSON.stringify(body),
      signal:  AbortSignal.timeout(15_000),
    });

    const data = await upstream.json();
    return NextResponse.json(data, { status: upstream.status });
  } catch (e) {
    return NextResponse.json({ error: `Splice unreachable: ${e}` }, { status: 503 });
  }
}
