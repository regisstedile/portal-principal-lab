import { NextRequest, NextResponse } from 'next/server';
import { guardLocalApi } from '@/lib/local-api';
import fs from 'fs';
import path from 'path';

// ── Types ────────────────────────────────────────────────────────────────────

export interface LocalSample {
  id: number;
  name: string;
  relPath: string;  // relative to D:\1-SPLICER — used by /api/samples-audio
  genre: string;    // genre folder slug (e.g. "1-MELODIC-TECHNO")
  pack: string;     // pack folder name
  bpm: number | null;
  key: string | null;
  type: 'loop' | 'one-shot';
  category: string; // drums | bass | synth | vocals | melody | fx | other
  size: number;     // bytes — 0 if not available
}

type BuildStatus = 'idle' | 'building' | 'done' | 'error';

interface State {
  status: BuildStatus;
  samples: LocalSample[];
  scanned: number;
  error: string;
}

// ── Constants ────────────────────────────────────────────────────────────────

const ROOT          = 'D:\\1-SPLICER';
const INDEX_PATH    = path.join(ROOT, 'local-samples-index.json');
// Splicer-compatible JSON (absolute paths) — loaded by the Splicer app at localhost:5173
const SPLICER_JSON  = path.join(ROOT, 'local-samples-splicer.json');
const GENRES     = [
  '1-MELODIC-TECHNO',
  '2-PROGRESSIVE-HOUSE',
  '3-DEEP-HOUSE',
  '4-TECHNO',
  '5-BRAZILIAN-BASS',
  '6-AFRO-HOUSE',
];
const AUDIO_EXTS = new Set(['.wav', '.mp3', '.aiff', '.aif', '.flac']);

// ── Module-level state ───────────────────────────────────────────────────────

const state: State = { status: 'idle', samples: [], scanned: 0, error: '' };
let idCounter = 0;

// ── Metadata extraction from filename ────────────────────────────────────────

function extractBpm(name: string): number | null {
  const m = name.match(/\b(\d{2,3})[_ ]?(?:bpm|BPM|Bpm)\b/)
         ?? name.match(/[_\s](\d{2,3})[_\s]/);
  if (!m) return null;
  const v = parseInt(m[1], 10);
  return v >= 60 && v <= 220 ? v : null;
}

const KEY_RE = /[_\s]((?:[A-G][b#]?(?:m|min|maj|M|Min|Maj|MIN|MAJ)?)|(?:[A-G][b#]?m))[_\s.]/i;

function extractKey(name: string): string | null {
  const m = name.match(KEY_RE);
  return m ? m[1] : null;
}

function detectCategory(name: string): string {
  const n = name.toLowerCase();
  if (/kick|kik|bd|bass.?drum/.test(n))          return 'drums';
  if (/snare|clap|hat|hh|perc|tom|cymb|crash|rim/.test(n)) return 'drums';
  if (/drum|beat|loop.+rhythm/.test(n))           return 'drums';
  if (/bass(?!oon)/.test(n))                      return 'bass';
  if (/synth|lead|arp|saw|pluck/.test(n))         return 'synth';
  if (/voc|vocal|voice|choir|speech/.test(n))     return 'vocals';
  if (/pad|atm|ambi|texture|string|keys/.test(n)) return 'synth';
  if (/chord|melody|melodic|piano|keys/.test(n))  return 'melody';
  if (/fx|effect|riser|down|sweep|noise/.test(n)) return 'fx';
  if (/loop/.test(n))                             return 'loop';
  return 'other';
}

function detectType(name: string): 'loop' | 'one-shot' {
  return /loop|full|break|groove/i.test(name) ? 'loop' : 'one-shot';
}

// ── Scanner ──────────────────────────────────────────────────────────────────

async function scanDir(
  dir: string,
  genre: string,
  pack: string,
  acc: LocalSample[],
): Promise<void> {
  let entries: fs.Dirent[];
  try {
    entries = await fs.promises.readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await scanDir(fullPath, genre, pack || entry.name, acc);
    } else if (entry.isFile() && AUDIO_EXTS.has(path.extname(entry.name).toLowerCase())) {
      let size = 0;
      try { size = (await fs.promises.stat(fullPath)).size; } catch { /* skip */ }
      const relPath = path.relative(ROOT, fullPath).replace(/\\/g, '/');
      acc.push({
        id:       ++idCounter,
        name:     entry.name,
        relPath,
        genre,
        pack,
        bpm:      extractBpm(entry.name),
        key:      extractKey(entry.name),
        type:     detectType(entry.name),
        category: detectCategory(entry.name),
        size,
      });
      state.scanned = acc.length;
    }
  }
}

async function buildIndex(): Promise<void> {
  if (state.status === 'building') return;
  state.status  = 'building';
  state.scanned = 0;
  idCounter     = 0;

  const acc: LocalSample[] = [];
  try {
    for (const genre of GENRES) {
      const samplesDir = path.join(ROOT, genre, 'SAMPLES');
      if (!fs.existsSync(samplesDir)) continue;
      const packs = await fs.promises.readdir(samplesDir, { withFileTypes: true });
      for (const p of packs) {
        if (p.isDirectory()) {
          await scanDir(path.join(samplesDir, p.name), genre, p.name, acc);
        }
      }
    }
    state.samples = acc;
    state.status  = 'done';

    // Persist SAAS index (relPath)
    fs.writeFileSync(INDEX_PATH, JSON.stringify(acc), 'utf-8');

    // Persist Splicer-compatible index (absolute paths + LocalSamplesDatabase format)
    const byGenre: Record<string,number> = {};
    const byCat:   Record<string,number> = {};
    const byPack:  Record<string,number> = {};
    const byKey:   Record<string,number> = {};
    let withBpm = 0, withKey = 0;
    for (const s of acc) {
      byGenre[s.genre]  = (byGenre[s.genre]  ?? 0) + 1;
      byCat[s.category] = (byCat[s.category] ?? 0) + 1;
      byPack[s.pack]    = (byPack[s.pack]    ?? 0) + 1;
      if (s.bpm)  withBpm++;
      if (s.key) { byKey[s.key] = (byKey[s.key] ?? 0) + 1; withKey++; }
    }
    const splicerDb = {
      version:      '2.0',
      generated_at: new Date().toISOString(),
      input_dir:    ROOT,
      statistics:   { total_samples: acc.length, by_genre: byGenre, by_category: byCat, by_pack: byPack, by_key: byKey, with_bpm: withBpm, with_key: withKey },
      samples:      acc.map(s => ({
        id:         s.id,
        name:       s.name,
        path:       path.join(ROOT, s.relPath.replace(/\//g, path.sep)), // absolute path for Splicer
        pack:       s.pack,
        genre:      s.genre,
        bpm:        s.bpm,
        key:        s.key,
        categories: [s.category],
        tags:       [s.category, s.genre.replace(/^\d+-/, '').toLowerCase(), s.type].filter(Boolean),
        type:       s.type,
        size:       s.size,
        duration:   null,
        waveform:   null,
      })),
    };
    fs.writeFileSync(SPLICER_JSON, JSON.stringify(splicerDb), 'utf-8');
  } catch (e) {
    state.status = 'error';
    state.error  = String(e);
  }
}

// ── Load from disk if index exists ───────────────────────────────────────────

function tryLoadFromDisk(): boolean {
  if (!fs.existsSync(INDEX_PATH)) return false;
  try {
    state.samples = JSON.parse(fs.readFileSync(INDEX_PATH, 'utf-8')) as LocalSample[];
    state.status  = 'done';
    idCounter     = state.samples.length;
    return true;
  } catch {
    return false;
  }
}

// Load on first import
tryLoadFromDisk();

// ── Route handler ─────────────────────────────────────────────────────────────

export async function GET(req: NextRequest) {
  const blocked = guardLocalApi(req);
  if (blocked) return blocked;

  const { searchParams } = new URL(req.url);

  // Trigger background build
  if (searchParams.get('build') === '1') {
    if (state.status !== 'building') buildIndex(); // fire-and-forget
    return NextResponse.json({ status: state.status, scanned: state.scanned });
  }

  // Status / stats endpoint
  if (searchParams.get('stats') === '1') {
    const byGenre: Record<string, number> = {};
    const byCat:   Record<string, number> = {};
    let withBpm = 0, withKey = 0;
    for (const s of state.samples) {
      byGenre[s.genre]    = (byGenre[s.genre]    ?? 0) + 1;
      byCat[s.category]   = (byCat[s.category]   ?? 0) + 1;
      if (s.bpm)  withBpm++;
      if (s.key)  withKey++;
    }
    return NextResponse.json({
      status:   state.status,
      scanned:  state.scanned,
      total:    state.samples.length,
      by_genre: byGenre,
      by_category: byCat,
      with_bpm: withBpm,
      with_key: withKey,
    });
  }

  // Not indexed yet
  if (state.status !== 'done') {
    return NextResponse.json({ status: state.status, scanned: state.scanned, samples: [], total: 0 });
  }

  // Filter + paginate
  const q        = searchParams.get('q')?.toLowerCase() ?? '';
  const genre    = searchParams.get('genre') ?? '';
  const category = searchParams.get('category') ?? '';
  const type     = searchParams.get('type') ?? '';
  const key      = searchParams.get('key') ?? '';
  const bpmMin   = searchParams.has('bpm_min') ? Number(searchParams.get('bpm_min')) : null;
  const bpmMax   = searchParams.has('bpm_max') ? Number(searchParams.get('bpm_max')) : null;
  const page     = Math.max(0, parseInt(searchParams.get('page') ?? '0'));
  const limit    = Math.min(Math.max(1, parseInt(searchParams.get('limit') ?? '50')), 200);

  let filtered = state.samples;
  if (genre)           filtered = filtered.filter(s => s.genre === genre);
  if (category)        filtered = filtered.filter(s => s.category === category);
  if (type)            filtered = filtered.filter(s => s.type === type);
  if (key)             filtered = filtered.filter(s => s.key?.toLowerCase() === key.toLowerCase());
  if (bpmMin !== null) filtered = filtered.filter(s => s.bpm !== null && s.bpm >= bpmMin);
  if (bpmMax !== null) filtered = filtered.filter(s => s.bpm !== null && s.bpm <= bpmMax);
  if (q)               filtered = filtered.filter(s => s.name.toLowerCase().includes(q));

  const total = filtered.length;
  const slice = filtered.slice(page * limit, (page + 1) * limit);

  return NextResponse.json({ status: 'done', samples: slice, total, page, limit });
}
