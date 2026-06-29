import { NextRequest, NextResponse } from 'next/server';
import {
  findReferences,
  findSimilar,
  getGenreStats,
  listGenres,
  searchMidi,
} from '@/lib/music-intel';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const action = searchParams.get('action') ?? 'ref';

  try {
    switch (action) {
      case 'ref': {
        const tracks = findReferences({
          genre:       searchParams.get('genre') ?? undefined,
          bpm:         searchParams.get('bpm') ? Number(searchParams.get('bpm')) : undefined,
          bpmRange:    searchParams.get('bpmRange') ? Number(searchParams.get('bpmRange')) : 6,
          camelot:     searchParams.get('camelot') ?? undefined,
          mood:        (searchParams.get('mood') as any) ?? undefined,
          energy:      (searchParams.get('energy') as any) ?? undefined,
          instrumental: searchParams.get('instrumental') === 'true',
          limit:       searchParams.get('limit') ? Number(searchParams.get('limit')) : 20,
        });
        return NextResponse.json({ tracks });
      }

      case 'similar': {
        const title  = searchParams.get('title') ?? '';
        const result = findSimilar({
          title,
          artist: searchParams.get('artist') ?? undefined,
          genre:  searchParams.get('genre') ?? undefined,
          limit:  searchParams.get('limit') ? Number(searchParams.get('limit')) : 20,
        });
        return NextResponse.json(result);
      }

      case 'stats': {
        const genre = searchParams.get('genre') ?? '';
        if (!genre) {
          const genres = listGenres(60);
          return NextResponse.json({ genres });
        }
        const stats = getGenreStats(genre);
        if (!stats) return NextResponse.json({ error: 'Genre not found' }, { status: 404 });
        return NextResponse.json(stats);
      }

      case 'genres': {
        const genres = listGenres(80);
        return NextResponse.json({ genres });
      }

      case 'midi': {
        const midis = searchMidi({
          game:    searchParams.get('game')    ?? undefined,
          console: searchParams.get('console') ?? undefined,
          search:  searchParams.get('search')  ?? undefined,
          limit:   searchParams.get('limit') ? Number(searchParams.get('limit')) : 20,
        });
        return NextResponse.json({ midis });
      }

      default:
        return NextResponse.json({ error: `Unknown action: ${action}` }, { status: 400 });
    }
  } catch (err: unknown) {
    console.error('music-intelligence error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal error' },
      { status: 500 }
    );
  }
}
