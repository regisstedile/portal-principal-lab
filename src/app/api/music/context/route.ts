import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const STYLE_DNA_PATH = process.env.STYLE_DNA_PATH;

function loadStyleDna(): Record<string, any> | null {
  if (!STYLE_DNA_PATH) return null;
  try {
    return JSON.parse(fs.readFileSync(path.resolve(STYLE_DNA_PATH), 'utf-8'));
  } catch {
    return null;
  }
}

const SECTIONS_DEFAULT = [
  { name: 'Intro',     duration_s: 45,  energy: 'low',    description: 'Atmospheric, minimal percussion, pads layered slowly' },
  { name: 'Build-up',  duration_s: 60,  energy: 'rising', description: 'Filter sweeps, tension building, kick entering' },
  { name: 'Main Drop', duration_s: 90,  energy: 'peak',   description: 'Full energy: bassline + kick + melodic lead' },
  { name: 'Breakdown', duration_s: 45,  energy: 'low',    description: 'Strip back, melodic motif, riser to next drop' },
  { name: 'Outro',     duration_s: 60,  energy: 'decay',  description: 'Elements leaving gradually, atmospheric close' },
];

export async function GET(req: NextRequest) {
  const base = req.nextUrl.origin;
  const sp   = new URL(req.url).searchParams;
  const bpmHint   = sp.has('bpm')   ? Number(sp.get('bpm'))   : null;
  const keyHint   = sp.get('key')   ?? null;
  const genreHint = sp.get('genre') ?? null;

  // 1. Load StyleDNA
  const dna = loadStyleDna();

  // 2. Fetch MIDI stats + samples in parallel (internal, no ElevenLabs)
  const [midiResult, samplesResult] = await Promise.allSettled([
    fetch(`${base}/api/midi-catalog?stats=1`).then(r => r.ok ? r.json() : null),
    fetch(`${base}/api/samples-catalog`).then(r => r.ok ? r.json() : null),
  ]);

  const midi    = midiResult.status    === 'fulfilled' ? midiResult.value    : null;
  const samples = samplesResult.status === 'fulfilled' ? samplesResult.value : null;

  // 3. Derive key + BPM suggestions
  // dna.keys is an array: [{ key_scale: "C-2 0", percentage: 100 }]
  const dnaKeyRoot = (dna?.keys as any[])?.[0]?.key_scale?.split(/[\s-]/)?.[0] ?? null;
  // Dominant mode from MIDI catalog
  const dominantMode = (midi?.topModes as any[])?.[0]?.mode ?? 'minor';
  const suggestedKey = keyHint
    ?? (dnaKeyRoot ? `${dnaKeyRoot} ${dominantMode}` : null)
    ?? (midi?.topKeys as any[])?.[0]?.key_full  // already includes mode e.g. "C major"
    ?? 'C minor';

  // Filter BPM buckets to music range (≥ 60) and pick most common
  const musicBpmBuckets: { bucket: number; n: number }[] = (midi?.bpmBuckets ?? [])
    .filter((b: any) => b.bucket >= 60)
    .sort((a: any, b: any) => b.n - a.n);

  const suggestedBpm = bpmHint
    ?? Math.round(dna?.bpm?.average ?? (musicBpmBuckets[0]?.bucket ?? 120) + 5);

  // 4. StyleDNA roles (probability >= 0.5)
  const roles: { role: string; probability: number; volume_db: number }[] = dna
    ? Object.entries(dna.roles ?? {})
        .filter(([, v]: any) => v.probability >= 0.5)
        .map(([role, v]: any) => ({
          role,
          probability: Math.round(v.probability * 100) / 100,
          volume_db: v.volume_db,
        }))
        .sort((a, b) => b.probability - a.probability)
    : [];

  // 5. Group sample packs by genre
  const packsByGenre: Record<string, string[]> = {};
  if (samples?.items) {
    for (const item of samples.items as any[]) {
      const g = item.genre_label ?? item.genero ?? 'Other';
      if (!packsByGenre[g]) packsByGenre[g] = [];
      const label = item.label ?? item.pack;
      if (label && !packsByGenre[g].includes(label)) packsByGenre[g].push(label);
    }
  }

  // Filter by genre hint if provided
  const relevantPacks = genreHint
    ? Object.fromEntries(
        Object.entries(packsByGenre).filter(([g]) =>
          g.toLowerCase().includes(genreHint.toLowerCase())
        )
      )
    : packsByGenre;

  // 6. Build enriched prompt string (ready to inject into /api/music/plan)
  const parts: string[] = [];

  parts.push(`BPM: ${suggestedBpm}. Key: ${suggestedKey}.`);

  if (roles.length) {
    parts.push(`Sound roles (by probability): ${roles.map(r => `${r.role} (${Math.round(r.probability * 100)}%)`).join(', ')}.`);
  }

  if (midi?.topKeys?.length) {
    const keyDist = (midi.topKeys as any[]).slice(0, 4).map((k: any) => `${k.key_full} (${k.n} MIDIs)`).join(', ');
    parts.push(`Library key distribution: ${keyDist}.`);
  }

  if (musicBpmBuckets.length) {
    const bpmDist = musicBpmBuckets.slice(0, 3).map(b => `${b.bucket}-${b.bucket + 9} BPM (${b.n} MIDIs)`).join(', ');
    parts.push(`Library BPM clusters: ${bpmDist}.`);
  }

  const topPacks = Object.entries(relevantPacks)
    .map(([g, packs]) => `${g}: ${packs.slice(0, 4).join(', ')}`)
    .join('; ');
  if (topPacks) {
    parts.push(`Available sample packs: ${topPacks}.`);
  }

  if (dna?.style_name) {
    parts.push(`Style reference: ${dna.style_name}.`);
  }

  parts.push(`Structure: ${SECTIONS_DEFAULT.map(s => `${s.name} (${s.duration_s}s)`).join(' → ')}.`);

  const enrichedPrompt = parts.join(' ');

  return NextResponse.json({
    generated_at: new Date().toISOString(),
    inputs: { bpm_hint: bpmHint, key_hint: keyHint, genre_hint: genreHint },
    // — Recommendations —
    suggested_bpm: suggestedBpm,
    suggested_key: suggestedKey,
    sections: SECTIONS_DEFAULT,
    total_duration_s: SECTIONS_DEFAULT.reduce((s, x) => s + x.duration_s, 0),
    // — From StyleDNA —
    style_dna: dna
      ? { style_name: dna.style_name, bpm: dna.bpm, roles }
      : null,
    // — From MIDI catalog —
    midi_catalog: midi
      ? {
          total_files: midi.total,
          top_keys: midi.topKeys,
          top_modes: midi.topModes,
          bpm_distribution: musicBpmBuckets,
          top_packs: midi.topPacks,
        }
      : null,
    // — From samples catalog —
    sample_packs_by_genre: relevantPacks,
    sample_packs_total: Object.values(packsByGenre).flat().length,
    // — Ready to use in /api/music/plan —
    enriched_prompt: enrichedPrompt,
  });
}
