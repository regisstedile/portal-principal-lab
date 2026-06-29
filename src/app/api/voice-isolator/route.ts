import { NextRequest, NextResponse } from 'next/server';

export const maxDuration = 120;

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.ELEVENLABS_SOUND_API_KEY ?? process.env.ELEVENLABS_API_KEY;
    if (!apiKey) return NextResponse.json({ error: 'API key não configurada' }, { status: 500 });

    const formData = await req.formData();
    const file = formData.get('audio') as File;
    if (!file) return NextResponse.json({ error: 'Campo "audio" obrigatório' }, { status: 400 });
    if (file.size > 500 * 1024 * 1024) return NextResponse.json({ error: 'Arquivo maior que 500MB' }, { status: 413 });

    const apiForm = new FormData();
    apiForm.append('audio', file);

    const response = await fetch('https://api.elevenlabs.io/v1/audio-isolation', {
      method: 'POST',
      headers: { 'xi-api-key': apiKey },
      body: apiForm,
    });

    if (!response.ok) {
      const err = await response.text();
      return NextResponse.json({ error: 'ElevenLabs error', details: err }, { status: response.status });
    }

    const audio = await response.arrayBuffer();
    const contentType = response.headers.get('Content-Type') ?? 'audio/mpeg';
    return new NextResponse(audio, {
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `attachment; filename="isolated-${Date.now()}.mp3"`,
      },
    });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Erro interno' }, { status: 500 });
  }
}
