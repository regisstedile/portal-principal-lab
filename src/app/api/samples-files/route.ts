import { NextRequest, NextResponse } from 'next/server';
import { guardLocalApi } from '@/lib/local-api';
import fs from 'fs';
import path from 'path';

const SPLICER_ROOT = 'D:\\1-SPLICER';
const AUDIO_EXTS   = new Set(['.wav', '.mp3', '.aiff', '.aif', '.flac', '.ogg']);
const MAX_FILES    = 60;

function isAudio(name: string) {
  return AUDIO_EXTS.has(path.extname(name).toLowerCase());
}

// Sanitise: resolve path and confirm it stays inside SPLICER_ROOT
function safeResolve(...parts: string[]): string | null {
  const resolved = path.resolve(SPLICER_ROOT, ...parts);
  return resolved.startsWith(SPLICER_ROOT) ? resolved : null;
}

export async function GET(req: NextRequest) {
  const blocked = guardLocalApi(req);
  if (blocked) return blocked;

  const { searchParams } = new URL(req.url);
  const genero  = searchParams.get('genero')  ?? '';
  const pack    = searchParams.get('pack')    ?? '';
  const subdir  = searchParams.get('subdir')  ?? '';   // optional sub-folder

  if (!genero || !pack) {
    return NextResponse.json({ error: 'genero e pack obrigatorios' }, { status: 400 });
  }

  // Base pack dir: D:\1-SPLICER\{genero}\SAMPLES\{pack}
  const packDir = safeResolve(genero, 'SAMPLES', pack);
  if (!packDir || !fs.existsSync(packDir)) {
    return NextResponse.json({ error: `Pack não encontrado: ${genero}/SAMPLES/${pack}` }, { status: 404 });
  }

  // Optional subdir inside the pack
  const targetDir = subdir
    ? safeResolve(genero, 'SAMPLES', pack, subdir)
    : packDir;

  if (!targetDir || !fs.existsSync(targetDir)) {
    return NextResponse.json({ error: 'Subdiretório não encontrado' }, { status: 404 });
  }

  const entries = fs.readdirSync(targetDir, { withFileTypes: true });

  const dirs: { name: string; path: string }[] = [];
  const files: { name: string; relPath: string; size: number; ext: string }[] = [];

  for (const entry of entries) {
    if (entry.isDirectory()) {
      dirs.push({
        name: entry.name,
        path: subdir ? `${subdir}/${entry.name}` : entry.name,
      });
    } else if (entry.isFile() && isAudio(entry.name)) {
      if (files.length < MAX_FILES) {
        const full = path.join(targetDir, entry.name);
        const size = fs.statSync(full).size;
        const relPath = [genero, 'SAMPLES', pack, ...(subdir ? [subdir] : []), entry.name].join('/');
        files.push({ name: entry.name, relPath, size, ext: path.extname(entry.name).slice(1).toLowerCase() });
      }
    }
  }

  // Sort: preview files first, then alphabetical
  files.sort((a, b) => {
    const aPreview = /preview/i.test(a.name) ? 0 : 1;
    const bPreview = /preview/i.test(b.name) ? 0 : 1;
    if (aPreview !== bPreview) return aPreview - bPreview;
    return a.name.localeCompare(b.name);
  });

  return NextResponse.json({ dirs, files, total: entries.length });
}
