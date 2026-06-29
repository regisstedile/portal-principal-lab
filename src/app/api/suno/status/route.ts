import { NextRequest, NextResponse } from 'next/server';
import { kieResults } from '../../kie/callback/route';

const MODE = process.env.SUNO_MODE ?? 'kie';
const SUNO_API_URL = process.env.SUNO_API_URL ?? '';

// Normaliza tracks de qualquer fonte para formato unificado
function normalizeTracks(raw: any): any[] {
  if (!raw) return [];
  // gcui-art/suno-api: array de clips
  if (Array.isArray(raw)) return raw.map((c: any) => ({
    id: c.id,
    title: c.title,
    audio_url: c.audio_url,
    image_url: c.image_url,
    lyric: c.lyric,
    status: c.status,
    model_name: c.model_name,
  }));
  // KIE callback: { data: [...] } ou { data: { data: [...] } }
  const list = raw?.data?.data ?? raw?.data ?? [];
  if (Array.isArray(list)) return list;
  return [];
}

export async function GET(req: NextRequest) {
  const taskId = req.nextUrl.searchParams.get('taskId');
  if (!taskId) return NextResponse.json({ error: 'taskId obrigatório' }, { status: 400 });

  // ── Self-hosted: polling real via GET /api/get?ids= ─────────────────────────
  if (MODE === 'self-hosted' && SUNO_API_URL) {
    const r = await fetch(`${SUNO_API_URL}/api/get?ids=${taskId}`);
    if (!r.ok) return NextResponse.json({ status: 'error', error: await r.text() }, { status: r.status });
    const data = await r.json();
    const tracks = normalizeTracks(data);
    const allDone = tracks.every((t: any) => t.status === 'complete' || t.status === 'streaming');
    return NextResponse.json({
      status: allDone && tracks.length ? 'complete' : 'pending',
      tracks: allDone ? tracks : [],
      mode: 'self-hosted',
    });
  }

  // ── KIE: checa in-memory store (preenchido pelo webhook /api/kie/callback) ──
  const stored = kieResults.get(taskId);
  if (!stored) return NextResponse.json({ status: 'pending', mode: 'kie' });

  const tracks = normalizeTracks(stored);
  return NextResponse.json({ status: 'complete', tracks, mode: 'kie', raw: stored });
}
