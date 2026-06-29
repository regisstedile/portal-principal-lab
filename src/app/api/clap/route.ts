/**
 * Proxy para o FastAPI local (porta 7337) — CLAP text-search e similar.
 * Endpoints expostos:
 *   GET /api/clap?action=text&q=dark+punchy+kick&top=20&instrument=Kick
 *   GET /api/clap?action=similar&id=12345&top=20
 *   GET /api/clap?action=peaks&path=<absolute>
 */
import { NextRequest, NextResponse } from 'next/server';
import { guardLocalApi } from '@/lib/local-api';

const BASE = 'http://localhost:7337';

export async function GET(req: NextRequest) {
  const blocked = guardLocalApi(req);
  if (blocked) return blocked;

  const sp     = new URL(req.url).searchParams;
  const action = sp.get('action') ?? 'text';

  let upstream: string;

  if (action === 'text') {
    const q          = sp.get('q') ?? '';
    const top        = sp.get('top') ?? '20';
    const instrument = sp.get('instrument') ?? '';
    const style      = sp.get('style_folder') ?? '';
    if (!q) return NextResponse.json({ error: 'q required' }, { status: 400 });
    const p = new URLSearchParams({ q, top });
    if (instrument) p.set('instrument', instrument);
    if (style)      p.set('style_folder', style);
    upstream = `${BASE}/api/text-search?${p}`;
  } else if (action === 'similar') {
    const id  = sp.get('id') ?? '';
    const top = sp.get('top') ?? '20';
    const instrument = sp.get('instrument') ?? '';
    if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });
    const p = new URLSearchParams({ sample_id: id, top });
    if (instrument) p.set('instrument', instrument);
    upstream = `${BASE}/api/similar?${p}`;
  } else if (action === 'peaks') {
    const path = sp.get('path') ?? '';
    if (!path) return NextResponse.json({ error: 'path required' }, { status: 400 });
    upstream = `${BASE}/api/peaks?path=${encodeURIComponent(path)}&n_peaks=120`;
  } else {
    return NextResponse.json({ error: 'unknown action' }, { status: 400 });
  }

  try {
    const r = await fetch(upstream, { signal: AbortSignal.timeout(120_000) });
    const d = await r.json();
    return NextResponse.json(d, { status: r.status });
  } catch (e) {
    return NextResponse.json({ error: `FastAPI unreachable: ${e}` }, { status: 503 });
  }
}
