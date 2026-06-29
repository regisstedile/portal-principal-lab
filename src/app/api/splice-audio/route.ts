/**
 * Proxy + descramble do áudio preview do Splice.
 * GET /api/splice-audio?url=<encoded_splice_cdn_url>
 *
 * Splice entrega os previews como MP3 XOR-cifrados.
 * Fazemos o descramble server-side e retornamos audio/mpeg limpo.
 */
import { NextRequest, NextResponse } from 'next/server';
import { guardLocalApi } from '@/lib/local-api';
import { descrambleSample } from '@/lib/splice-descrambler';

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
      signal: AbortSignal.timeout(20_000),
    });

    if (!upstream.ok) {
      return NextResponse.json({ error: `CDN ${upstream.status}` }, { status: upstream.status });
    }

    const raw  = new Uint8Array(await upstream.arrayBuffer());
    const audio = descrambleSample(raw);

    return new Response(audio.buffer as ArrayBuffer, {
      headers: {
        'Content-Type':   'audio/mpeg',
        'Content-Length': String(audio.byteLength),
        'Cache-Control':  'private, max-age=3600',
      },
    });
  } catch (e) {
    return NextResponse.json({ error: `Fetch failed: ${e}` }, { status: 502 });
  }
}
