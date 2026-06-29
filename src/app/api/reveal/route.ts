import { NextRequest } from 'next/server';
import { guardLocalApi } from '@/lib/local-api';
import { exec } from 'child_process';

export async function GET(req: NextRequest) {
  const blocked = guardLocalApi(req);
  if (blocked) return blocked;

  const path = new URL(req.url).searchParams.get('path') ?? '';
  if (!path || path.includes('..')) return new Response('forbidden', { status: 403 });

  const safe = path.replace(/"/g, '').replace(/\//g, '\\');
  exec(`explorer /select,"${safe}"`);
  return new Response('ok');
}
