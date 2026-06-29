import { NextRequest, NextResponse } from 'next/server';
import { guardLocalApi } from '@/lib/local-api';
import Database from 'better-sqlite3';
import path from 'path';

const DB_PATH = 'D:\\1-SPLICER\\9-CODIGO\\2-music\\04-DATASETS\\music-db\\midi_catalog.db';

interface MidiRow {
  id: number;
  path: string;
  stem: string;
  pack: string;
  key_full: string | null;
  tonic: string | null;
  mode: string | null;
  bpm: number | null;
  n_notes: number | null;
  n_chords: number | null;
  pitch_lo: number | null;
  pitch_hi: number | null;
  pitch_center: number | null;
  avg_interval: number | null;
  main_duration: string | null;
  scale_notes: string | null;
  error: string | null;
}

function getDb() {
  return new Database(DB_PATH, { readonly: true });
}

export async function GET(req: NextRequest) {
  const blocked = guardLocalApi(req);
  if (blocked) return blocked;

  const sp = new URL(req.url).searchParams;
  const q        = sp.get('q')?.toLowerCase() ?? '';
  const key      = sp.get('key') ?? '';
  const mode     = sp.get('mode') ?? '';
  const bpmMin   = sp.has('bpm_min') ? Number(sp.get('bpm_min')) : null;
  const bpmMax   = sp.has('bpm_max') ? Number(sp.get('bpm_max')) : null;
  const pack     = sp.get('pack') ?? '';
  const page     = Math.max(0, parseInt(sp.get('page') ?? '0'));
  const limit    = Math.min(Math.max(1, parseInt(sp.get('limit') ?? '100')), 500);
  const statsOnly = sp.get('stats') === '1';

  let db: ReturnType<typeof Database>;
  try {
    db = getDb();
  } catch {
    return NextResponse.json({ error: `DB not found: ${DB_PATH}` }, { status: 404 });
  }

  try {
    if (statsOnly) {
      const total    = (db.prepare('SELECT COUNT(*) as n FROM midi_files').get() as { n: number }).n;
      const ok       = (db.prepare('SELECT COUNT(*) as n FROM midi_files WHERE error IS NULL').get() as { n: number }).n;
      const errors   = total - ok;
      const topKeys  = db.prepare('SELECT key_full, COUNT(*) n FROM midi_files WHERE error IS NULL GROUP BY key_full ORDER BY n DESC LIMIT 12').all() as { key_full: string; n: number }[];
      const topModes = db.prepare('SELECT mode, COUNT(*) n FROM midi_files WHERE error IS NULL GROUP BY mode ORDER BY n DESC').all() as { mode: string; n: number }[];
      const topPacks = db.prepare('SELECT pack, COUNT(*) n FROM midi_files WHERE error IS NULL GROUP BY pack ORDER BY n DESC LIMIT 20').all() as { pack: string; n: number }[];
      const bpmBuckets = db.prepare(`
        SELECT CAST(bpm/10 AS INT)*10 bucket, COUNT(*) n
        FROM midi_files WHERE error IS NULL AND bpm > 0
        GROUP BY bucket ORDER BY bucket
      `).all() as { bucket: number; n: number }[];
      db.close();
      return NextResponse.json({ total, ok, errors, topKeys, topModes, topPacks, bpmBuckets });
    }

    const clauses: string[] = ['error IS NULL'];
    const params: (string | number)[] = [];

    if (q) {
      clauses.push('(stem LIKE ? OR pack LIKE ?)');
      params.push(`%${q}%`, `%${q}%`);
    }
    if (key) {
      if (key.length <= 2) { clauses.push('tonic = ?'); params.push(key); }
      else                 { clauses.push('key_full LIKE ?'); params.push(`%${key}%`); }
    }
    if (mode)            { clauses.push('mode = ?');    params.push(mode); }
    if (pack)            { clauses.push('pack LIKE ?'); params.push(`%${pack}%`); }
    if (bpmMin !== null) { clauses.push('bpm >= ?');    params.push(bpmMin); }
    if (bpmMax !== null) { clauses.push('bpm <= ?');    params.push(bpmMax); }

    const where  = clauses.join(' AND ');
    const countQ = db.prepare(`SELECT COUNT(*) as n FROM midi_files WHERE ${where}`);
    const rowsQ  = db.prepare(`
      SELECT id, stem, pack, key_full, tonic, mode, bpm, n_notes, n_chords,
             pitch_lo, pitch_hi, pitch_center, avg_interval, main_duration, scale_notes, path
      FROM midi_files WHERE ${where}
      ORDER BY id
      LIMIT ? OFFSET ?
    `);

    const total = (countQ.get(...params) as { n: number }).n;
    const rows  = rowsQ.all(...params, limit, page * limit) as MidiRow[];
    db.close();

    // Strip D:\1-SPLICER prefix for display
    const items = rows.map(r => ({
      ...r,
      relPath: path.relative('D:\\1-SPLICER', r.path).replace(/\\/g, '/'),
    }));

    return NextResponse.json({ total, page, limit, items });
  } catch (e) {
    try { db.close(); } catch { /* */ }
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
