import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    // Usa chave dedicada para sound_generation, ou a chave principal como fallback
    const apiKey = process.env.ELEVENLABS_SOUND_API_KEY ?? process.env.ELEVENLABS_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: 'ELEVENLABS_API_KEY não configurada.' }, { status: 500 });
    }

    const { text, duration_seconds, prompt_influence = 0.3, looping = false } = await req.json();
    if (!text?.trim()) {
      return NextResponse.json({ error: 'Prompt (text) é obrigatório.' }, { status: 400 });
    }

    const payload: Record<string, unknown> = { text: text.trim(), prompt_influence };
    if (duration_seconds) payload.duration_seconds = duration_seconds;

    const response = await fetch('https://api.elevenlabs.io/v1/sound-generation', {
      method: 'POST',
      headers: { 'xi-api-key': apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errText = await response.text();
      let errJson: any = {};
      try { errJson = JSON.parse(errText); } catch {}

      const isMissingPerm =
        errJson?.detail?.status === 'missing_permissions' ||
        errText.includes('missing_permissions');

      if (isMissingPerm) {
        return NextResponse.json(
          {
            error: 'Permissão "sound_generation" ausente na chave API',
            fix: 'Acesse elevenlabs.io → Profile → API Keys → edite a chave e habilite "Sound Generation"',
          },
          { status: 403 }
        );
      }

      return NextResponse.json({ error: 'ElevenLabs error', details: errText }, { status: response.status });
    }

    const audio = await response.arrayBuffer();
    const contentType = looping ? 'audio/mpeg' : 'audio/wav';
    const ext = looping ? 'mp3' : 'wav';

    return new NextResponse(audio, {
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `attachment; filename="sfx-${Date.now()}.${ext}"`,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Erro interno' },
      { status: 500 }
    );
  }
}
