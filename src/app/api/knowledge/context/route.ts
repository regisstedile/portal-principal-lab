import { NextRequest, NextResponse } from 'next/server';
import {
  retrieveByEngine,
  retrieveAll,
  buildKnowledgePrompt,
} from '@/lib/knowledge-retriever';

const BOOK_KNOWLEDGE_PATH = process.env.BOOK_KNOWLEDGE_PATH ?? '';

export async function GET(req: NextRequest) {
  if (!BOOK_KNOWLEDGE_PATH) {
    return NextResponse.json(
      { error: 'BOOK_KNOWLEDGE_PATH not configured' },
      { status: 500 }
    );
  }

  const sp           = new URL(req.url).searchParams;
  const engineFilter = sp.get('engine') ?? null;   // exact match, case-insensitive
  const limitParam   = Math.min(parseInt(sp.get('limit') ?? '8', 10) || 8, 30);
  const budgetChars  = Math.min(parseInt(sp.get('budget') ?? '1500', 10) || 1500, 4000);

  if (engineFilter) {
    // Single-engine query
    const result = retrieveByEngine(BOOK_KNOWLEDGE_PATH, engineFilter, limitParam);
    if (!result) {
      return NextResponse.json(
        { error: `Engine not found: "${engineFilter}"`, available: null },
        { status: 404 }
      );
    }
    const prompt = buildKnowledgePrompt({ chunks_loaded: 0, engines_available: [engineFilter], books_used: result.sources, by_engine: { [engineFilter]: result } }, [engineFilter], budgetChars);
    return NextResponse.json({
      generated_at:      new Date().toISOString(),
      filter:            { engine: engineFilter, limit: limitParam, budget_chars: budgetChars },
      engine:            result,
      knowledge_prompt:  prompt,
    });
  }

  // Full context — all engines
  const summary = retrieveAll(BOOK_KNOWLEDGE_PATH, limitParam);
  if (!summary) {
    return NextResponse.json(
      { error: 'Failed to load BOOK_KNOWLEDGE.json', path: BOOK_KNOWLEDGE_PATH },
      { status: 500 }
    );
  }

  const prompt = buildKnowledgePrompt(summary, undefined, budgetChars);

  return NextResponse.json({
    generated_at:        new Date().toISOString(),
    source:              BOOK_KNOWLEDGE_PATH,
    filter:              { engine: null, limit: limitParam, budget_chars: budgetChars },
    chunks_loaded:       summary.chunks_loaded,
    engines_available:   summary.engines_available,
    books_used:          summary.books_used,
    by_engine:           summary.by_engine,
    knowledge_prompt:    prompt,
  });
}
