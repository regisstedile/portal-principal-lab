import { NextRequest, NextResponse } from 'next/server';
import { guardLocalApi } from '@/lib/local-api';
import Database from 'better-sqlite3';

const DB_PATH = 'D:\\1-SPLICER\\9-CODIGO\\2-music\\audio-ai\\sample-scanner\\samples.db';

function getDb() {
  return new Database(DB_PATH, { readonly: true });
}

const SORT_MAP: Record<string, string> = {
  id_asc:          'id ASC',
  bpm_asc:         'bpm ASC NULLS LAST',
  bpm_desc:        'bpm DESC NULLS LAST',
  energy_desc:     'energy DESC NULLS LAST',
  energy_asc:      'energy ASC NULLS LAST',
  filename_asc:    'filename ASC',
  filename_desc:   'filename DESC',
  duration_asc:    'duration ASC NULLS LAST',
  duration_desc:   'duration DESC NULLS LAST',
  instrument_asc:  'instrument ASC NULLS LAST',
  instrument_desc: 'instrument DESC NULLS LAST',
  key_asc:         'key ASC NULLS LAST',
  key_desc:        'key DESC NULLS LAST',
  chord_asc:       'chord ASC NULLS LAST',
  chord_desc:      'chord DESC NULLS LAST',
};

export async function GET(req: NextRequest) {
  const blocked = guardLocalApi(req);
  if (blocked) return blocked;

  const sp = new URL(req.url).searchParams;
  const q          = sp.get('q')?.toLowerCase() ?? '';
  const pack       = sp.get('pack')?.toLowerCase() ?? '';
  const instrument = sp.get('instrument') ?? '';
  const key        = sp.get('key') ?? '';
  const keyScale   = sp.get('key_scale') ?? '';
  const bpmMin     = sp.has('bpm_min') ? Number(sp.get('bpm_min')) : null;
  const bpmMax     = sp.has('bpm_max') ? Number(sp.get('bpm_max')) : null;
  const energyMin  = sp.has('energy_min') ? Number(sp.get('energy_min')) : null;
  const durationMax = sp.has('duration_max') ? Number(sp.get('duration_max')) : null;
  const page       = Math.max(0, parseInt(sp.get('page') ?? '0'));
  const limit      = Math.min(Math.max(1, parseInt(sp.get('limit') ?? '100')), 500);
  const sort        = sp.get('sort') ?? 'id_asc';
  const styleFolder = sp.get('style_folder') ?? '';
  const source      = sp.get('source') ?? 'all';       // 'all' | 'samples' | 'presets'
  const presetSynth = sp.get('preset_synth') ?? '';    // '1-SERUM' | '2-SERUM 2' | '5-SPIRE'
  const statsOnly   = sp.get('stats') === '1';

  let db: ReturnType<typeof Database>;
  try {
    db = getDb();
  } catch {
    return NextResponse.json({ error: `DB not found: ${DB_PATH}` }, { status: 404 });
  }

  try {
    if (statsOnly) {
      const total   = (db.prepare('SELECT COUNT(*) n FROM samples').get() as { n: number }).n;
      const ok      = (db.prepare('SELECT COUNT(*) n FROM samples WHERE error IS NULL').get() as { n: number }).n;
      const topInst = db.prepare(`
        SELECT instrument, COUNT(*) n FROM samples
        WHERE error IS NULL AND instrument IS NOT NULL AND instrument != ''
        GROUP BY instrument ORDER BY n DESC LIMIT 30
      `).all() as { instrument: string; n: number }[];
      const topKeys = db.prepare(`
        SELECT key, COUNT(*) n FROM samples
        WHERE error IS NULL AND key IS NOT NULL AND key != ''
        GROUP BY key ORDER BY n DESC LIMIT 16
      `).all() as { key: string; n: number }[];
      const topGenres = db.prepare(`
        SELECT style_folder, COUNT(*) n FROM samples
        WHERE error IS NULL AND style_folder IS NOT NULL AND style_folder != ''
        GROUP BY style_folder ORDER BY n DESC LIMIT 20
      `).all() as { style_folder: string; n: number }[];
      db.close();
      return NextResponse.json({ total, ok, topInst, topKeys, topGenres });
    }

    // ids param for favorites mode (comma-separated integers)
    const idsParam = sp.get('ids') ?? '';
    const idList   = idsParam ? idsParam.split(',').map(Number).filter(n => Number.isInteger(n) && n > 0) : [];

    const clauses: string[] = ['error IS NULL'];
    const params: (string | number)[] = [];

    if (idList.length > 0) { clauses.push(`id IN (${idList.join(',')})`); }
    if (q)           { clauses.push('(filename LIKE ? OR path LIKE ?)'); params.push(`%${q}%`, `%${q}%`); }
    if (pack)        { clauses.push('path LIKE ?');    params.push(`%${pack}%`); }
    if (instrument)  { clauses.push('instrument = ?'); params.push(instrument); }
    if (key)         { clauses.push('key = ?');        params.push(key); }
    if (keyScale)    { clauses.push('key_scale = ?');  params.push(keyScale); }
    if (bpmMin !== null)     { clauses.push('bpm >= ?');              params.push(bpmMin); }
    if (bpmMax !== null)     { clauses.push('bpm <= ?');              params.push(bpmMax); }
    if (energyMin !== null)  { clauses.push('energy >= ?');           params.push(energyMin); }
    if (durationMax !== null){ clauses.push('duration <= ?');         params.push(durationMax); }
    if (styleFolder)         { clauses.push('style_folder LIKE ?');   params.push(`%${styleFolder}%`); }
    if (source === 'samples') { clauses.push("path LIKE 'D:%'"); }
    if (source === 'presets') {
      if (presetSynth) { clauses.push('path LIKE ?'); params.push(`F:\\9-SAMPLES\\PRESETS\\${presetSynth}\\%`); }
      else             { clauses.push("path LIKE 'F:%'"); }
    }

    const where   = clauses.join(' AND ');
    const orderBy = SORT_MAP[sort] ?? 'id ASC';
    const total   = (db.prepare(`SELECT COUNT(*) n FROM samples WHERE ${where}`).get(...params) as { n: number }).n;
    const rows    = db.prepare(`
      SELECT id, filename, path, instrument, bpm, key, key_scale, energy,
             spectral_centroid, duration, chord, style
      FROM samples WHERE ${where}
      ORDER BY ${orderBy} LIMIT ? OFFSET ?
    `).all(...params, limit, page * limit) as Record<string, unknown>[];

    db.close();

    const items = rows.map(r => ({
      ...r,
      relPath: String(r.path ?? '').replace(/^D:\\1-SPLICER\\/, '').replace(/^F:\\/, 'F:/').replace(/\\/g, '/'),
    }));

    return NextResponse.json({ total, page, limit, items });
  } catch (e) {
    try { db.close(); } catch { /* */ }
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
