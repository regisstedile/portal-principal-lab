import { NextRequest } from 'next/server';
import { guardLocalApi } from '@/lib/local-api';
import fs from 'fs';
import path from 'path';

const SPLICER_ROOT   = 'D:\\1-SPLICER';
const PRESETS_ROOT_F = 'F:\\9-SAMPLES\\PRESETS';

const MIME: Record<string, string> = {
  wav:  'audio/wav',
  mp3:  'audio/mpeg',
  aiff: 'audio/aiff',
  aif:  'audio/aiff',
  flac: 'audio/flac',
  ogg:  'audio/ogg',
};

export async function GET(req: NextRequest) {
  const blocked = guardLocalApi(req);
  if (blocked) return blocked;

  const relPath = new URL(req.url).searchParams.get('path') ?? '';
  if (!relPath) return new Response('path required', { status: 400 });

  // Reject path traversal
  if (relPath.includes('..') || relPath.includes('\\')) {
    return new Response('forbidden', { status: 403 });
  }

  // relPath is either a D:-relative path ("foo/bar.wav") or an F: absolute path ("F:/9-SAMPLES/...")
  let absPath: string;
  if (relPath.startsWith('F:/')) {
    absPath = relPath.replace(/\//g, path.sep);
    if (!absPath.startsWith(PRESETS_ROOT_F)) return new Response('forbidden', { status: 403 });
  } else {
    absPath = path.join(SPLICER_ROOT, relPath.replace(/\//g, path.sep));
    if (!absPath.startsWith(SPLICER_ROOT)) return new Response('forbidden', { status: 403 });
  }
  if (!fs.existsSync(absPath))           return new Response('not found', { status: 404 });

  const ext  = path.extname(absPath).slice(1).toLowerCase();
  const mime = MIME[ext] ?? 'audio/octet-stream';
  const size = fs.statSync(absPath).size;

  const rangeHeader = req.headers.get('range');

  if (rangeHeader) {
    const m = rangeHeader.match(/bytes=(\d+)-(\d*)/);
    if (!m) return new Response('bad range', { status: 416 });

    const start     = parseInt(m[1], 10);
    const end       = m[2] ? parseInt(m[2], 10) : Math.min(start + 1024 * 512 - 1, size - 1);
    const chunkSize = end - start + 1;

    // Read only the requested bytes — no ReadableStream needed
    const buf = Buffer.allocUnsafe(chunkSize);
    const fd  = fs.openSync(absPath, 'r');
    fs.readSync(fd, buf, 0, chunkSize, start);
    fs.closeSync(fd);

    return new Response(buf, {
      status: 206,
      headers: {
        'Content-Type':   mime,
        'Content-Range':  `bytes ${start}-${end}/${size}`,
        'Accept-Ranges':  'bytes',
        'Content-Length': String(chunkSize),
        'Cache-Control':  'no-store',
      },
    });
  }

  // No Range header — serve full file (works for MP3 preview files ≤10 MB)
  const buffer = fs.readFileSync(absPath);
  return new Response(buffer, {
    headers: {
      'Content-Type':   mime,
      'Accept-Ranges':  'bytes',
      'Content-Length': String(size),
      'Cache-Control':  'no-store',
    },
  });
}
