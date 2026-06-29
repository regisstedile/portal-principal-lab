import { NextRequest } from 'next/server';
import { guardLocalApi } from '@/lib/local-api';
import fs from 'fs';
import path from 'path';

// Whitelisted root directories — only paths starting with one of these are allowed
const ALLOWED_ROOTS = [
  'D:\\1-SPLICER',
  'F:\\9-SAMPLES',
  'F:\\',
];

const MIME: Record<string, string> = {
  wav: 'audio/wav', mp3: 'audio/mpeg',
  aiff: 'audio/aiff', aif: 'audio/aiff',
  flac: 'audio/flac', ogg: 'audio/ogg',
};

export async function GET(req: NextRequest) {
  const blocked = guardLocalApi(req);
  if (blocked) return blocked;

  // Accept either ?path=<absolute> or ?rel=<relative to D:\1-SPLICER>
  const sp      = new URL(req.url).searchParams;
  const absParam = sp.get('path') ?? '';
  const relParam = sp.get('rel') ?? '';

  let absPath: string;
  if (absParam) {
    absPath = absParam.replace(/\//g, '\\');
  } else if (relParam) {
    absPath = path.join('D:\\1-SPLICER', relParam.replace(/\//g, '\\'));
  } else {
    return new Response('path or rel required', { status: 400 });
  }

  // Path traversal guard
  if (absPath.includes('..')) return new Response('forbidden', { status: 403 });

  const allowed = ALLOWED_ROOTS.some(root => absPath.startsWith(root));
  if (!allowed) return new Response('forbidden', { status: 403 });

  if (!fs.existsSync(absPath)) return new Response('not found', { status: 404 });

  const ext  = path.extname(absPath).slice(1).toLowerCase();
  const mime = MIME[ext] ?? 'audio/octet-stream';
  const size = fs.statSync(absPath).size;
  const rangeHeader = req.headers.get('range');

  if (rangeHeader) {
    const m = rangeHeader.match(/bytes=(\d+)-(\d*)/);
    if (!m) return new Response('bad range', { status: 416 });
    const start     = parseInt(m[1], 10);
    const end       = m[2] ? parseInt(m[2], 10) : Math.min(start + 512 * 1024 - 1, size - 1);
    const chunkSize = end - start + 1;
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
