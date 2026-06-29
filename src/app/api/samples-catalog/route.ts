import { NextRequest, NextResponse } from 'next/server';
import { guardLocalApi } from '@/lib/local-api';
import fs from 'fs';
import path from 'path';

const INVENTARIO_CSV = 'D:\\1-SPLICER\\9-CODIGO\\5-datasets\\inventories\\inventario_samples.csv';
const ENRICHED_DIR   = 'D:\\1-SPLICER';

const GENRE_LABELS: Record<string, string> = {
  '1-MELODIC-TECHNO':    'Melodic Techno',
  '2-PROGRESSIVE-HOUSE': 'Progressive House',
  '3-DEEP-HOUSE':        'Deep House',
  '4-TECHNO':            'Techno',
  '5-BRAZILIAN-BASS':    'Brazilian Bass',
  '6-AFRO-HOUSE':        'Afro House',
};

// ── CSV helpers ───────────────────────────────────────────────────────────────

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (const ch of line) {
    if (ch === '"') { inQuotes = !inQuotes; }
    else if (ch === ',' && !inQuotes) { result.push(current); current = ''; }
    else { current += ch; }
  }
  result.push(current);
  return result;
}

function parseCSV(text: string): Record<string, string>[] {
  const lines = text.replace(/\r/g, '').split('\n').filter(l => l.trim());
  if (lines.length < 2) return [];
  const headers = parseCSVLine(lines[0]);
  return lines.slice(1).map(line => {
    const vals = parseCSVLine(line);
    return Object.fromEntries(headers.map((h, i) => [h, vals[i] ?? '']));
  });
}

// ── Derived fields from CSV pack name ────────────────────────────────────────

const FORMAT_PAREN = /\s*\([^)]*(?:WAV|MIDI|SERUM\s*2?|SYLENTH\d*|DIVA|SPIRE|AIFF|TUTORIAL|FL|MP3|LOGIC|FLP|RX2)[^)]*\)/gi;
const FORMAT_BRACK = /\s*\[[^\]]*(?:WAV|MIDI|SERUM|20\d{2})[^\]]*\]/gi;
const YEAR_SUFFIX  = /\s*\b20\d{2}\b\s*$/;

function cleanPackTitle(pack: string): string {
  const dash = pack.indexOf(' - ');
  let title = dash > 0 ? pack.slice(dash + 3) : pack;
  title = title.replace(FORMAT_PAREN, '').replace(FORMAT_BRACK, '').replace(YEAR_SUFFIX, '');
  return title.replace(/\s{2,}/g, ' ').trim();
}

function extractLabel(pack: string): string {
  const dash = pack.indexOf(' - ');
  return dash > 0 ? pack.slice(0, dash).trim() : pack;
}

function extractFormats(pack: string): string[] {
  const formats: string[] = [];
  const known = ['WAV','MIDI','SERUM 2','SERUM','SYLENTH1','SYLENTH','DIVA','SPIRE','TUTORIAL','AIFF','RX2','FL','MP3'];
  const upper = pack.toUpperCase();
  for (const f of known) if (upper.includes(f)) formats.push(f);
  return formats;
}

function extractYear(pack: string): number | null {
  const m = pack.match(/\b(20\d{2})\b/);
  return m ? parseInt(m[1]) : null;
}

// ── Find latest enriched JSON ─────────────────────────────────────────────────

function findLatestEnriched(): string | null {
  if (!fs.existsSync(ENRICHED_DIR)) return null;
  const files = fs.readdirSync(ENRICHED_DIR)
    .filter(f => f.startsWith('inventario_samples_enriched_') && f.endsWith('.json'))
    .sort()
    .reverse();
  return files.length > 0 ? path.join(ENRICHED_DIR, files[0]) : null;
}

// ── API handler ───────────────────────────────────────────────────────────────

export async function GET(req: NextRequest) {
  const blocked = guardLocalApi(req);
  if (blocked) return blocked;

  if (!fs.existsSync(INVENTARIO_CSV)) {
    return NextResponse.json({ error: `CSV não encontrado: ${INVENTARIO_CSV}` }, { status: 404 });
  }

  // Load CSV (source of truth for pack list)
  const raw  = fs.readFileSync(INVENTARIO_CSV, 'utf-8');
  const rows = parseCSV(raw);

  // Try to load enriched JSON
  const enrichedFile = findLatestEnriched();
  const enrichedMap  = new Map<string, Record<string, unknown>>();
  if (enrichedFile) {
    try {
      const enriched: Record<string, unknown>[] = JSON.parse(fs.readFileSync(enrichedFile, 'utf-8'));
      for (const e of enriched) {
        enrichedMap.set(e.pack as string, e);
      }
    } catch { /* ignore parse error */ }
  }

  const items = rows.map(r => {
    const pack    = r.pack ?? '';
    const enr     = enrichedMap.get(pack) ?? {};
    const label   = (enr.label as string) || extractLabel(pack);
    const title   = (enr.title as string) || cleanPackTitle(pack);
    const genero  = r.genero ?? '';

    return {
      pack,
      genero,
      genre_label:  GENRE_LABELS[genero] ?? genero,
      label,
      title,
      formats:      extractFormats(pack),
      year:         extractYear(pack),
      arqs:         parseInt(r.arqs ?? '0') || 0,
      tamanho_mb:   parseFloat(r.tamanho_mb ?? '0') || 0,
      // Enriched fields (empty strings/arrays if not enriched yet)
      url:          (enr.url as string)         ?? '',
      image_url:    (enr.image_url as string)   ?? '',
      description:  (enr.description as string) ?? '',
      bpm:          (enr.bpm as string)         ?? '',
      content:      (enr.content as Record<string, number>) ?? {},
      style_tags:   (enr.style_tags as string[]) ?? [],
    };
  });

  // Stats
  const generos    = Object.fromEntries(
    Object.keys(GENRE_LABELS).map(g => [g, items.filter(i => i.genero === g).length])
  );
  const allLabels  = [...new Set(items.map(i => i.label))].sort();
  const allFormats = [...new Set(items.flatMap(i => i.formats))].sort();
  const enrichedCount = items.filter(i => i.url).length;

  return NextResponse.json({
    items,
    stats: {
      total:     items.length,
      enriched:  enrichedCount,
      generos,
      labels:    allLabels.length,
      formats:   Object.fromEntries(allFormats.map(f => [f, items.filter(i => i.formats.includes(f)).length])),
      enriched_file: enrichedFile ? path.basename(enrichedFile) : null,
    },
  });
}
