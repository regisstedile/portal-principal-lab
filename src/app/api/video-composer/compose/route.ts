import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const { scene, type } = await req.json();
    if (!scene || !type) {
      return NextResponse.json({ error: '"scene" e "type" são obrigatórios' }, { status: 400 });
    }

    if (type === 'tts') {
      const text = scene.narrator_text?.trim();
      if (!text) return NextResponse.json({ error: 'narrator_text vazio' }, { status: 400 });

      const apiKey = process.env.ELEVENLABS_API_KEY;
      if (!apiKey) return NextResponse.json({ error: 'ELEVENLABS_API_KEY não configurada' }, { status: 500 });

      const voiceId = scene.voice_id ?? 'pNInz6obpgDQGcFmaJgB';
      const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
        method: 'POST',
        headers: { 'xi-api-key': apiKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          model_id: 'eleven_multilingual_v2',
          voice_settings: { stability: 0.5, similarity_boost: 0.75, style: 0.3, use_speaker_boost: true },
        }),
      });

      if (!r.ok) {
        const err = await r.text();
        return NextResponse.json({ error: `ElevenLabs TTS: ${err}` }, { status: r.status });
      }

      const audio = await r.arrayBuffer();
      return new NextResponse(audio, {
        headers: {
          'Content-Type': 'audio/mpeg',
          'Content-Disposition': `attachment; filename="narr-s${scene.number}.mp3"`,
        },
      });
    }

    if (type === 'sfx') {
      const sfxPrompt = scene.sfx_prompt?.trim();
      if (!sfxPrompt) return NextResponse.json({ error: 'sfx_prompt vazio' }, { status: 400 });

      const apiKey = process.env.ELEVENLABS_SOUND_API_KEY ?? process.env.ELEVENLABS_API_KEY;
      if (!apiKey) return NextResponse.json({ error: 'ELEVENLABS_API_KEY não configurada' }, { status: 500 });

      const r = await fetch('https://api.elevenlabs.io/v1/sound-generation', {
        method: 'POST',
        headers: { 'xi-api-key': apiKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: sfxPrompt,
          duration_seconds: Math.min(scene.duration ?? 10, 22),
          prompt_influence: 0.3,
        }),
      });

      if (!r.ok) {
        const err = await r.text();
        let errJson: any = {};
        try { errJson = JSON.parse(err); } catch {}
        if (errJson?.detail?.status === 'missing_permissions' || err.includes('missing_permissions')) {
          return NextResponse.json(
            { error: 'Permissão "sound_generation" ausente na chave API. Habilite em elevenlabs.io → API Keys.' },
            { status: 403 }
          );
        }
        return NextResponse.json({ error: `ElevenLabs SFX: ${err}` }, { status: r.status });
      }

      const audio = await r.arrayBuffer();
      return new NextResponse(audio, {
        headers: {
          'Content-Type': 'audio/mpeg',
          'Content-Disposition': `attachment; filename="sfx-s${scene.number}.mp3"`,
        },
      });
    }

    return NextResponse.json({ error: '"type" deve ser "tts" ou "sfx"' }, { status: 400 });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Erro interno' },
      { status: 500 }
    );
  }
}
