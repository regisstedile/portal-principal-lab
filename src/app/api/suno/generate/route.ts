import { NextRequest, NextResponse } from 'next/server';
import { kieResults } from '../../kie/callback/route';

export const maxDuration = 30;

const MODE = process.env.SUNO_MODE ?? 'kie';
const SUNO_API_URL = process.env.SUNO_API_URL ?? '';
const SUNO_COOKIE = process.env.SUNO_COOKIE ?? '';
const KIE_KEY = process.env.KIE_API_KEY ?? '';

// ── Self-hosted (gcui-art/suno-api) ───────────────────────────────────────────
async function generateSelfHosted(body: any) {
  const endpoint = body.customMode
    ? `${SUNO_API_URL}/api/custom_generate`
    : `${SUNO_API_URL}/api/generate`;

  const payload = body.customMode
    ? { tags: body.style, title: body.title, prompt: body.prompt, make_instrumental: body.instrumental, model: 'chirp-v4-5', wait_audio: false }
    : { prompt: body.prompt, make_instrumental: body.instrumental, model: 'chirp-v4-5', wait_audio: false };

  const r = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!r.ok) throw new Error(`Suno self-hosted error: ${r.status} ${await r.text()}`);
  const data = await r.json();

  // gcui retorna array de clips com ids
  const ids = Array.isArray(data) ? data.map((c: any) => c.id).join(',') : data.ids;
  return { taskId: ids, mode: 'self-hosted' };
}

// ── KIE.ai (middleman) ────────────────────────────────────────────────────────
async function generateKie(body: any) {
  const callBackUrl = `${process.env.NEXT_PUBLIC_SITE_URL}/api/kie/callback`;

  const payload = body.customMode
    ? { model: body.model ?? 'V5', customMode: true, prompt: body.prompt, style: body.style, title: body.title ?? body.prompt.substring(0, 40), instrumental: body.instrumental, callBackUrl }
    : { model: body.model ?? 'V5', customMode: false, prompt: body.prompt, instrumental: body.instrumental, callBackUrl };

  const r = await fetch('https://api.kie.ai/api/v1/generate', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${KIE_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = await r.json();
  if (data.code !== 200) throw new Error(data.msg ?? 'KIE error');
  return { taskId: data.data?.taskId, mode: 'kie' };
}

// ── Route handler ─────────────────────────────────────────────────────────────
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    if (!body.prompt?.trim()) return NextResponse.json({ error: 'prompt obrigatório' }, { status: 400 });

    const result = MODE === 'self-hosted' && SUNO_API_URL
      ? await generateSelfHosted(body)
      : await generateKie(body);

    return NextResponse.json({ ok: true, ...result });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Erro interno' }, { status: 500 });
  }
}
