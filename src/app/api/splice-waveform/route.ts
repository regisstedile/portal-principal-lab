/**
 * Proxy + descompressão do waveform do Splice.
 * GET /api/splice-waveform?url=<encoded_splice_cdn_url>
 *
 * Splice entrega waveforms como JSON gzip-comprimido (array de amplitudes).
 * Descomprimimos server-side e retornamos o array normalizado.
 */
import { NextRequest, NextResponse } from 'next/server';
import { guardLocalApi } from '@/lib/local-api';
import { gunzipSync } from 'zlib';

export async function GET(req: NextRequest) {
  const blocked = guardLocalApi(req);
  if (blocked) return blocked;

  const url = new URL(req.url).searchParams.get('url') ?? '';
  if (!url || !url.startsWith('https://')) {
    return NextResponse.json({ error: 'url required' }, { status: 400 });
  }

  try {
    const upstream = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Referer':    'https://splice.com/',
      },
      signal: AbortSignal.timeout(10_000),
    });

    if (!upstream.ok) {
      return NextResponse.json({ error: `CDN ${upstream.status}` }, { status: upstream.status });
    }

    const raw          = Buffer.from(await upstream.arrayBuffer());
    const decompressed = gunzipSync(raw);
    const amplitudes   = JSON.parse(decompressed.toString('utf8')) as number[];

    if (!Array.isArray(amplitudes) || amplitudes.length === 0) {
      return NextResponse.json({ error: 'invalid waveform data' }, { status: 422 });
    }

    // Normalize to 0-1
    const max    = Math.max(...amplitudes);
    const normal = max > 0 ? amplitudes.map(v => v / max) : amplitudes;

    return NextResponse.json(normal, {
      headers: { 'Cache-Control': 'public, max-age=86400' },
    });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 502 });
  }
}
