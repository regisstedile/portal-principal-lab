import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { applyLocalRateLimit, guardLocalApi } from '@/lib/local-api';

const KIE_CLAUDE_URL = 'https://api.kie.ai/claude/v1/messages';
const BRIGHTDATA_URL = 'https://api.brightdata.com/request';

const tones = {
  educational: 'educacional e didatico, como um professor explicando para alunos',
  conversational: 'conversacional e natural, como uma pessoa falando diretamente com outra',
  formal: 'formal e profissional, como uma apresentacao corporativa',
} as const;
const durations = { '30s': 75, '60s': 150, '2min': 300, '5min': 750 } as const;
const languages = { pt: 'portugues', ru: 'russo', en: 'ingles', es: 'espanhol' } as const;

const requestSchema = z.object({
  content: z.string().trim().min(40).max(20000),
  language: z.enum(['pt', 'ru', 'en', 'es']).default('pt'),
  tone: z.enum(['educational', 'conversational', 'formal']).default('educational'),
  targetDuration: z.enum(['30s', '60s', '2min', '5min']).default('60s'),
  enrichWithWeb: z.boolean().default(false),
  webQuery: z.string().max(300).default(''),
});

type KieResponse = { content?: Array<{ type?: string; text?: string }>; credits_consumed?: number };
interface WebResult { title: string; description: string; link: string }
interface WebSearchOutcome { results: WebResult[]; failed: boolean }

// Strip patterns that could be used for prompt injection from external snippets
function sanitizeSnippet(text: string): string {
  return text
    .replace(/\n/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/ignore\s+(all\s+)?previous\s+instructions?/gi, '')
    .replace(/you\s+are\s+now\s+/gi, '')
    .replace(/act\s+as\s+/gi, '')
    .replace(/new\s+instructions?:/gi, '')
    .replace(/system\s*:/gi, '')
    .replace(/assistant\s*:/gi, '')
    .trim()
    .slice(0, 300);
}

const BLOCKED_DOMAIN_PATTERN = /\.(tk|ml|ga|cf|gq)$|^localhost$|^127\.|^0\.0\.0/i;
function isValidUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return (u.protocol === 'https:' || u.protocol === 'http:')
      && u.hostname.includes('.')
      && !BLOCKED_DOMAIN_PATTERN.test(u.hostname);
  } catch {
    return false;
  }
}

// In-memory cache: avoids repeat BrightData charges for identical queries within 10 min
const searchCache = new Map<string, { results: WebResult[]; expiresAt: number }>();
const CACHE_TTL_MS = 10 * 60 * 1000;

async function webSearch(query: string): Promise<WebSearchOutcome> {
  const token = process.env.BRIGHTDATA_API_TOKEN;
  const zone = process.env.BRIGHTDATA_SERP_ZONE || process.env.BRIGHTDATA_ZONE || 'web_unlocker1';
  if (!token) return { results: [], failed: false };

  const cacheKey = `${zone}:${query}`;
  const cached = searchCache.get(cacheKey);
  if (cached && Date.now() < cached.expiresAt) {
    return { results: cached.results, failed: false };
  }

  try {
    const r = await fetch(BRIGHTDATA_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url: `https://www.google.com/search?q=${encodeURIComponent(query)}&brd_json=1`,
        zone,
        format: 'raw',
        data_format: 'parsed_light',
      }),
      signal: AbortSignal.timeout(15000),
    });
    if (!r.ok) {
      console.error(`BrightData ${r.status}: ${(await r.text()).slice(0, 200)}`);
      return { results: [], failed: true };
    }
    const data = await r.json();
    const organic: WebResult[] = Array.isArray(data?.organic) ? data.organic : [];
    const seen = new Set<string>();
    const results = organic
      .filter(e => e.title && e.description && isValidUrl(e.link) && !seen.has(e.link) && seen.add(e.link))
      .map(e => ({
        title: sanitizeSnippet(e.title),
        description: sanitizeSnippet(e.description),
        link: e.link,
      }))
      .slice(0, 5);

    searchCache.set(cacheKey, { results, expiresAt: Date.now() + CACHE_TTL_MS });
    return { results, failed: false };
  } catch {
    return { results: [], failed: true };
  }
}

function splitBeats(script: string) {
  const paragraphs = script.split(/\n\s*\n+/).map(value => value.trim()).filter(value => value.length > 10);
  if (paragraphs.length > 1) return paragraphs;

  const sentences = script.match(/[^.!?\n]+[.!?]+|[^.!?\n]+$/g)?.map(value => value.trim()).filter(Boolean) ?? [];
  const beats: string[] = [];
  for (const sentence of sentences) {
    const previous = beats.at(-1);
    if (previous && previous.split(/\s+/).length < 35) beats[beats.length - 1] = `${previous} ${sentence}`;
    else beats.push(sentence);
  }
  return beats.length ? beats : [script.trim()];
}

export async function POST(req: NextRequest) {
  const blocked = guardLocalApi(req) || applyLocalRateLimit(req);
  if (blocked) return blocked;
  const apiKey = process.env.KIEAI_API_KEY || process.env.KIE_API_KEY;
  if (!apiKey) return NextResponse.json({ error: 'KIEAI_API_KEY ou KIE_API_KEY nao configurada' }, { status: 500 });

  try {
    const input = requestSchema.parse(await req.json());
    const targetWords = durations[input.targetDuration];

    let webResults: WebResult[] = [];
    let webSearchFailed = false;
    let webContext = '';
    if (input.enrichWithWeb) {
      const query = input.webQuery.trim() ||
        input.content.slice(0, 200).replace(/[#*\[\]\n]+/g, ' ').replace(/\s+/g, ' ').trim();
      const outcome = await webSearch(query);
      webResults = outcome.results;
      webSearchFailed = outcome.failed;
      if (webResults.length) {
        const snippets = webResults.map((r, i) => `[${i + 1}] ${r.title}: ${r.description}`).join('\n');
        webContext = `\n\nContexto adicional da web (use para enriquecer o roteiro, nao copie literalmente):\n${snippets}`;
      }
    }

    const prompt = `Voce transforma material de estudo em roteiro de video narrado.\n\nRegras:\n- Escreva em ${languages[input.language]}\n- Tom ${tones[input.tone]}\n- Use aproximadamente ${targetWords} palavras para ${input.targetDuration}\n- Use somente linguagem falada, sem titulos, bullets, markdown ou listas\n- Preserve fatos e termos tecnicos, explicando-os de forma acessivel\n- Use paragrafos curtos; cada paragrafo deve representar uma cena de 8 a 20 segundos\n- Comece diretamente no assunto e encerre naturalmente${webContext}\n\nMaterial de origem:\n${input.content}`;

    const response = await fetch(KIE_CLAUDE_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'claude-haiku-4-5',
        max_tokens: input.targetDuration === '5min' ? 4096 : 2048,
        stream: false,
        messages: [{ role: 'user', content: prompt }],
      }),
      signal: AbortSignal.timeout(90000),
      cache: 'no-store',
    });

    if (!response.ok) {
      const detail = (await response.text()).slice(0, 300);
      console.error(`KIE.AI ${response.status}: ${detail}`);
      return NextResponse.json({ error: `KIE.AI recusou a geracao (${response.status})` }, { status: 502 });
    }

    const data = await response.json() as KieResponse;
    const script = data.content?.filter(block => block.type === 'text' || block.text).map(block => block.text ?? '').join('\n').trim();
    if (!script) return NextResponse.json({ error: 'A IA retornou uma resposta vazia' }, { status: 502 });

    const beats = splitBeats(script);
    const wordCount = script.split(/\s+/).filter(Boolean).length;
    return NextResponse.json({
      script,
      beats,
      wordCount,
      estimatedDuration: Math.round(wordCount / 2.5),
      creditsConsumed: data.credits_consumed,
      webSources: webResults.map(r => ({ title: r.title, link: r.link })),
      webSearchFailed,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Conteudo ou configuracoes invalidas; limite de 20.000 caracteres' }, { status: 400 });
    }
    if (error instanceof Error && error.name === 'TimeoutError') {
      return NextResponse.json({ error: 'A KIE.AI excedeu 90 segundos' }, { status: 504 });
    }
    console.error('Falha ao gerar roteiro', error);
    return NextResponse.json({ error: 'Falha interna ao gerar o roteiro' }, { status: 500 });
  }
}
