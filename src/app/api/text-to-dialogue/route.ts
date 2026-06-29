import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.ELEVENLABS_SOUND_API_KEY ?? process.env.ELEVENLABS_API_KEY;
    if (!apiKey) return NextResponse.json({ error: 'API key não configurada' }, { status: 500 });

    const body = await req.json();
    const { inputs, model_id = 'eleven_v3' } = body;

    if (!inputs?.length) return NextResponse.json({ error: 'inputs[] obrigatório' }, { status: 400 });

    const response = await fetch('https://api.elevenlabs.io/v1/text-to-dialogue', {
      method: 'POST',
      headers: { 'xi-api-key': apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model_id, inputs }),
    });

    if (!response.ok) {
      const err = await response.text();
      let parsed: any = {};
      try { parsed = JSON.parse(err); } catch {}
      if (parsed?.detail?.status === 'missing_permissions') {
        return NextResponse.json({
          error: 'Permissão "text_to_speech" ausente',
          fix: 'Habilite "Text to Speech" na chave API em elevenlabs.io → Profile → API Keys',
        }, { status: 403 });
      }
      return NextResponse.json({ error: 'ElevenLabs error', details: err }, { status: response.status });
    }

    const audio = await response.arrayBuffer();
    return new NextResponse(audio, {
      headers: {
        'Content-Type': 'audio/mpeg',
        'Content-Disposition': `attachment; filename="dialogue-${Date.now()}.mp3"`,
      },
    });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Erro interno' }, { status: 500 });
  }
}
