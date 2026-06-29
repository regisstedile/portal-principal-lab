import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const CATALOG = 'D:\\1-SPLICER\\9-CODIGO\\6-tools\\second-brain\\data\\catalog\\screenplays.jsonl';
const ALLOWED_ROOT = 'D:\\1-SPLICER\\9-CODIGO\\6-tools\\second-brain\\data\\docs\\screenplays';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const platform = searchParams.get('platform');
  const genre    = searchParams.get('genre');
  const q        = searchParams.get('q')?.toLowerCase();
  const loadPath = searchParams.get('path'); // ?path=... → retorna texto completo

  // Retorna texto de um roteiro específico
  if (loadPath) {
    const resolved = path.resolve(loadPath);
    if (!resolved.startsWith(path.resolve(ALLOWED_ROOT))) {
      return NextResponse.json({ error: 'path não permitido' }, { status: 403 });
    }
    if (!fs.existsSync(resolved)) {
      return NextResponse.json({ error: 'arquivo não encontrado' }, { status: 404 });
    }
    const text = fs.readFileSync(resolved, 'utf-8');
    // Extrai só o corpo (remove front-matter markdown: # Título, > Fonte, etc.)
    const body = text.replace(/^#[^\n]*\n(>[^\n]*\n)*/m, '').trim();
    return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }

  // Lista o catálogo
  if (!fs.existsSync(CATALOG)) {
    return NextResponse.json({ screenplays: [], total: 0 });
  }

  const lines = fs.readFileSync(CATALOG, 'utf-8').split('\n').filter(Boolean);
  let screenplays: any[] = lines.map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);

  if (platform) screenplays = screenplays.filter(s => s.platform === platform);
  if (genre)    screenplays = screenplays.filter(s => s.genre?.toLowerCase().includes(genre.toLowerCase()));
  if (q)        screenplays = screenplays.filter(s => s.title.toLowerCase().includes(q));

  return NextResponse.json({ screenplays, total: screenplays.length });
}
