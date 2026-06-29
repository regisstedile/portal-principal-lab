/**
 * music-intel.ts — queries diretas no music.db (43k tracks, 1209 gêneros, 28k MIDIs)
 * Usa better-sqlite3 (síncrono, sem I/O async overhead)
 */
import Database from 'better-sqlite3';
import path from 'path';

const DB_PATH = path.join(process.cwd(), 'data', 'music.db');

const CAMELOT_NOTES: Record<string, string> = {
  '1A':'Ab min','2A':'Eb min','3A':'Bb min','4A':'F min','5A':'C min','6A':'G min',
  '7A':'D min','8A':'A min','9A':'E min','10A':'B min','11A':'F# min','12A':'C# min',
  '1B':'B maj','2B':'F# maj','3B':'C# maj','4B':'Ab maj','5B':'Eb maj','6B':'Bb maj',
  '7B':'F maj','8B':'C maj','9B':'G maj','10B':'D maj','11B':'A maj','12B':'E maj',
};

// Aliases: quando o usuário digita X, busca nos gêneros mais próximos no banco
// Regra: não incluir gêneros genéricos como "Dance" ou "Electronic" (muito amplos)
const GENRE_ALIASES: Record<string, string[]> = {
  'Melodic Techno':    ['Techno', 'Progressive House', 'Trance'],
  'Melodic House':     ['Progressive House', 'House', 'Deep House'],
  'Organic House':     ['Deep House', 'House'],
  'Tech House':        ['Electro House', 'House', 'Techno'],
  'Afro House':        ['Afrobeats', 'House'],
  'Deep Tech':         ['Deep House', 'Techno'],
  'Progressive':       ['Progressive House', 'Trance'],
  'Minimal Techno':    ['Techno'],
  'Industrial Techno': ['Techno'],
  'Chillwave':         ['Indie Pop', 'Alternative Dance'],
  'Synthwave':         ['Electro', 'Alternative Dance'],
};

function resolveGenres(genre: string): string[] {
  const exact = [genre];
  const aliases = GENRE_ALIASES[genre] ?? [];
  return [...new Set([...exact, ...aliases])];
}

// BPM default por gênero: aplicado quando nenhum BPM é fornecido pelo usuário
const GENRE_BPM_RANGE: Record<string, [number, number]> = {
  'Melodic Techno':    [122, 145],
  'Techno':            [120, 150],
  'Progressive House': [118, 135],
  'House':             [116, 132],
  'Electro House':     [124, 135],
  'Deep House':        [112, 128],
  'Tech House':        [120, 135],
  'Afro House':        [118, 130],
  'Trance':            [128, 148],
  'Big Room':          [124, 135],
  'Dubstep':           [136, 145],
  'Drum & Bass':       [160, 185],
  'EDM':               [120, 145],
};

function getDb() {
  try {
    return new Database(DB_PATH, { readonly: true });
  } catch {
    return null;
  }
}

function camelotNeighbors(cam: string): string[] {
  const m = cam.match(/^(\d+)([AB])$/);
  if (!m) return [];
  const num = parseInt(m[1]);
  const letter = m[2];
  const other = letter === 'A' ? 'B' : 'A';
  const prev = num === 1 ? 12 : num - 1;
  const next = num === 12 ? 1 : num + 1;
  return [`${num}${other}`, `${prev}${letter}`, `${next}${letter}`];
}

export type Track = {
  id: number;
  title: string;
  artist: string;
  year: number | null;
  bpm: number | null;
  key_name: string | null;
  mode_name: string | null;
  camelot: string | null;
  camelot_note: string | null;
  energy: number | null;
  danceability: number | null;
  valence: number | null;
  instrumentalness: number | null;
  popularity: number | null;
  genres: string[];
};

export type GenreStats = {
  genre: string;
  count: number;
  bpm_avg: number;
  bpm_min: number;
  bpm_max: number;
  energy_avg: number;
  danceability_avg: number;
  valence_avg: number;
  major_pct: number;
  top_camelot: { cam: string; note: string; count: number }[];
};

export type VgMidi = {
  id: number;
  song_name: string;
  game: string;
  console: string;
  composer: string;
  url: string;
};

function attachGenres(db: Database.Database, tracks: any[]): Track[] {
  const stmt = db.prepare(
    'SELECT genre FROM track_genres WHERE track_id = ? LIMIT 4'
  );
  return tracks.map((t) => ({
    ...t,
    camelot_note: t.camelot ? (CAMELOT_NOTES[t.camelot] ?? t.camelot) : null,
    genres: (stmt.all(t.id) as { genre: string }[]).map((r) => r.genre),
  }));
}

// ── Reference Finder ──────────────────────────────────────────────────────────
export function findReferences(params: {
  genre?: string;
  bpm?: number;
  bpmRange?: number;
  camelot?: string;
  mood?: 'dark' | 'happy' | 'hypnotic' | 'neutral';
  energy?: 'low' | 'mid' | 'high';
  instrumental?: boolean;
  limit?: number;
}): Track[] {
  const db = getDb();
  if (!db) return [];
  const { genre, bpm, bpmRange = 6, camelot, mood, energy, instrumental, limit = 20 } = params;

  const conditions: string[] = [];
  const bindings: any[] = [];

  if (genre) {
    const genres = resolveGenres(genre);
    const orClauses = genres.map(() => 'genre LIKE ?').join(' OR ');
    conditions.push(`t.id IN (SELECT track_id FROM track_genres WHERE ${orClauses})`);
    genres.forEach(g => bindings.push(`%${g}%`));
  }
  if (bpm) {
    conditions.push('t.bpm BETWEEN ? AND ?');
    bindings.push(bpm - bpmRange, bpm + bpmRange);
  } else if (genre) {
    const autoRange = GENRE_BPM_RANGE[genre];
    if (autoRange) {
      conditions.push('t.bpm BETWEEN ? AND ?');
      bindings.push(autoRange[0], autoRange[1]);
    }
  }
  if (camelot) {
    const cams = [camelot, ...camelotNeighbors(camelot)];
    conditions.push(`t.camelot IN (${cams.map(() => '?').join(',')})`);
    bindings.push(...cams);
  }
  if (mood === 'dark')    { conditions.push('t.valence < 0.4'); }
  if (mood === 'happy')   { conditions.push('t.valence > 0.6'); }
  if (mood === 'hypnotic'){ conditions.push('t.danceability > 0.6'); }
  if (energy === 'high')  { conditions.push('t.energy > 0.75'); }
  if (energy === 'low')   { conditions.push('t.energy < 0.5'); }
  if (energy === 'mid')   { conditions.push('t.energy BETWEEN 0.5 AND 0.75'); }
  if (instrumental)       { conditions.push('t.instrumentalness > 0.4'); }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  // Quando genre é fornecido: prioriza energy (relevância eletrônica) sobre popularity (mainstream)
  const orderBy = genre
    ? 't.energy DESC, t.danceability DESC, t.popularity DESC'
    : 't.popularity DESC, t.energy DESC';
  const rows = db.prepare(
    `SELECT DISTINCT t.* FROM tracks t ${where} ORDER BY ${orderBy} LIMIT ${limit * 3}`
  ).all(...bindings);

  const result = attachGenres(db, rows as any[]);
  db.close();

  // Deduplica: normaliza título removendo "(Radio Edit)", "feat. X", etc.
  const normalizeTitle = (t: string) =>
    t.toLowerCase()
      .replace(/\s*[\(\[][^\)\]]*[\)\]]/g, '')   // remove parênteses/colchetes
      .replace(/\s*-\s*(radio edit|original radio edit|extended mix|club mix)/gi, '')
      .trim();

  const seen = new Set<string>();
  return result.filter((t) => {
    const key = `${t.artist.split(',')[0].trim().toLowerCase()}|${normalizeTitle(t.title)}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, limit);
}

// ── Similar-to ────────────────────────────────────────────────────────────────
export function findSimilar(params: {
  title: string;
  artist?: string;
  genre?: string;
  limit?: number;
}): { reference: Track | null; similar: Track[] } {
  const db = getDb();
  if (!db) return { reference: null, similar: [] };
  const { title, artist, genre, limit = 20 } = params;

  const refRows = db.prepare(
    `SELECT * FROM tracks WHERE title LIKE ? ORDER BY popularity DESC LIMIT 5`
  ).all(`%${title}%`) as any[];

  if (!refRows.length) { db.close(); return { reference: null, similar: [] }; }
  const ref = attachGenres(db, refRows)[0];

  const bpmLo = (ref.bpm ?? 128) * 0.88;
  const bpmHi = (ref.bpm ?? 128) * 1.12;

  const conditions = ['bpm BETWEEN ? AND ?', 'id != ?'];
  const bindings: any[] = [bpmLo, bpmHi, ref.id];

  if (genre) {
    conditions.push('id IN (SELECT track_id FROM track_genres WHERE genre LIKE ?)');
    bindings.push(`%${genre}%`);
  }

  const pool = db.prepare(
    `SELECT * FROM tracks WHERE ${conditions.join(' AND ')} LIMIT 2000`
  ).all(...bindings) as any[];

  const refCam = ref.camelot ?? '';
  const neighbors = new Set([refCam, ...camelotNeighbors(refCam)]);

  const scored = pool.map((t: any) => {
    let dist = 0;
    if (t.bpm && ref.bpm) dist += Math.abs(t.bpm - ref.bpm) / 20;
    if (t.energy   != null && ref.energy   != null) dist += Math.abs(t.energy   - ref.energy);
    if (t.valence  != null && ref.valence  != null) dist += Math.abs(t.valence  - ref.valence);
    if (t.danceability != null && ref.danceability != null)
      dist += 0.5 * Math.abs(t.danceability - ref.danceability);
    if (t.camelot === refCam) dist -= 0.6;
    else if (neighbors.has(t.camelot)) dist -= 0.3;
    return { ...t, _dist: dist };
  });

  scored.sort((a: any, b: any) => a._dist - b._dist);
  const result = attachGenres(db, scored.slice(0, limit));
  db.close();
  return { reference: ref, similar: result };
}

// ── Genre Stats ───────────────────────────────────────────────────────────────
export function getGenreStats(genre: string): GenreStats | null {
  const db = getDb();
  if (!db) return null;
  const rows = db.prepare(
    `SELECT t.* FROM tracks t
     JOIN track_genres tg ON t.id = tg.track_id
     WHERE tg.genre LIKE ?`
  ).all(`%${genre}%`) as any[];

  if (!rows.length) { db.close(); return null; }

  const bpms   = rows.map((r) => r.bpm).filter(Boolean) as number[];
  const energs = rows.map((r) => r.energy).filter((v) => v != null) as number[];
  const dances = rows.map((r) => r.danceability).filter((v) => v != null) as number[];
  const vals   = rows.map((r) => r.valence).filter((v) => v != null) as number[];
  const modes  = rows.map((r) => r.mode).filter((v) => v != null) as number[];

  const mean = (arr: number[]) => arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;

  const camCount: Record<string, number> = {};
  rows.forEach((r) => { if (r.camelot && r.camelot !== '?') camCount[r.camelot] = (camCount[r.camelot] ?? 0) + 1; });
  const topCamelot = Object.entries(camCount)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5)
    .map(([cam, count]) => ({ cam, note: CAMELOT_NOTES[cam] ?? cam, count }));

  db.close();
  return {
    genre,
    count:          rows.length,
    bpm_avg:        Math.round(mean(bpms) * 10) / 10,
    bpm_min:        Math.min(...bpms),
    bpm_max:        Math.max(...bpms),
    energy_avg:     Math.round(mean(energs) * 1000) / 1000,
    danceability_avg: Math.round(mean(dances) * 1000) / 1000,
    valence_avg:    Math.round(mean(vals) * 1000) / 1000,
    major_pct:      Math.round(modes.filter((m) => m === 1).length / modes.length * 100),
    top_camelot:    topCamelot,
  };
}

// ── Genre List ────────────────────────────────────────────────────────────────
export function listGenres(limit = 60): { genre: string; count: number }[] {
  const db = getDb();
  if (!db) return [];
  const rows = db.prepare(
    `SELECT genre, COUNT(*) as count FROM track_genres
     GROUP BY genre ORDER BY count DESC LIMIT ?`
  ).all(limit) as { genre: string; count: number }[];
  db.close();
  return rows;
}

// ── VG MIDI Search ────────────────────────────────────────────────────────────
export function searchMidi(params: {
  game?: string;
  console?: string;
  search?: string;
  limit?: number;
}): VgMidi[] {
  const db = getDb();
  if (!db) return [];
  const { game, console: cons, search, limit = 20 } = params;
  const conditions: string[] = [];
  const bindings: any[] = [];

  if (game)   { conditions.push('game LIKE ?');    bindings.push(`%${game}%`); }
  if (cons)   { conditions.push('console LIKE ?'); bindings.push(`%${cons}%`); }
  if (search) { conditions.push('(song_name LIKE ? OR game LIKE ?)'); bindings.push(`%${search}%`, `%${search}%`); }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const rows = db.prepare(`SELECT * FROM vg_midi ${where} LIMIT ${limit}`).all(...bindings);
  db.close();
  return rows as VgMidi[];
}
