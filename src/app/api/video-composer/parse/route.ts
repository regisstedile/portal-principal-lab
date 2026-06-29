import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const { roteiro } = await req.json();
    if (!roteiro?.trim()) {
      return NextResponse.json({ error: 'roteiro obrigatório' }, { status: 400 });
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: 'OPENAI_API_KEY não configurada' }, { status: 500 });
    }

    const r = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        response_format: { type: 'json_object' },
        temperature: 0.3,
        messages: [
          {
            role: 'system',
            content: `Você é um analisador de roteiros de cinema. Analise o roteiro e extraia cada cena em JSON.

Retorne EXATAMENTE este formato:
{
  "scenes": [
    {
      "number": 1,
      "location": "EXT. CIDADE - NOITE",
      "duration": 10,
      "mood": "dark cinematic",
      "narrator_text": "Texto exato de narração da cena em português",
      "sfx_prompt": "rain on glass, distant traffic, neon hum",
      "music_prompt": "dark orchestral cinematic 85bpm tension building strings",
      "voice_id": "pNInz6obpgDQGcFmaJgB"
    }
  ]
}

Regras:
- duration: estimativa em segundos baseada no volume de ação/fala (mín 5, máx 30)
- mood: inglês, 2-4 palavras de atmosfera (ex: "dark cinematic", "tense suspense", "epic heroic")
- sfx_prompt: sons ambiente em inglês descritivos para ElevenLabs SFX
- music_prompt: estilo musical em inglês com BPM estimado para ElevenLabs Music
- voice_id: "pNInz6obpgDQGcFmaJgB" para narrador masculino grave, "EXAVITQu4vr4xnSDxMaL" para feminino
- narrator_text: extraia o texto de narração/diálogo literalmente do roteiro; se não houver, crie um adequado à cena`,
          },
          { role: 'user', content: roteiro },
        ],
      }),
    });

    if (!r.ok) {
      const err = await r.text();
      return NextResponse.json({ error: `OpenAI error: ${r.status} ${err}` }, { status: 500 });
    }

    const data = await r.json();
    const content = data.choices?.[0]?.message?.content ?? '{}';

    let parsed: any;
    try {
      parsed = JSON.parse(content);
    } catch {
      return NextResponse.json({ error: 'Falha ao parsear JSON da IA', raw: content }, { status: 500 });
    }

    const scenes = (parsed.scenes ?? []).map((s: any, i: number) => ({
      id: `scene-${i + 1}`,
      number: s.number ?? i + 1,
      location: s.location ?? `CENA ${i + 1}`,
      duration: Math.max(5, Math.min(30, s.duration ?? 10)),
      mood: s.mood ?? 'cinematic',
      narrator_text: s.narrator_text ?? '',
      sfx_prompt: s.sfx_prompt ?? 'ambient atmosphere',
      music_prompt: s.music_prompt ?? 'cinematic instrumental 90bpm',
      voice_id: s.voice_id ?? 'pNInz6obpgDQGcFmaJgB',
    }));

    return NextResponse.json({ scenes });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Erro interno' }, { status: 500 });
  }
}
