import { NextRequest, NextResponse } from 'next/server';

export const maxDuration = 120;

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.ELEVENLABS_SOUND_API_KEY ?? process.env.ELEVENLABS_API_KEY;
    if (!apiKey) return NextResponse.json({ error: 'API key não configurada' }, { status: 500 });

    const formData = await req.formData();
    const file = formData.get('audio') as File;
    const modelId = (formData.get('model_id') as string) || 'scribe_v1';
    const diarize = formData.get('diarize') === 'true';

    if (!file) return NextResponse.json({ error: 'Campo "audio" obrigatório' }, { status: 400 });

    const apiForm = new FormData();
    apiForm.append('audio', file);
    apiForm.append('model_id', modelId);
    if (diarize) apiForm.append('diarize', 'true');

    const response = await fetch('https://api.elevenlabs.io/v1/speech-to-text', {
      method: 'POST',
      headers: { 'xi-api-key': apiKey },
      body: apiForm,
    });

    if (!response.ok) {
      const err = await response.text();
      return NextResponse.json({ error: 'ElevenLabs error', details: err }, { status: response.status });
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Erro interno' }, { status: 500 });
  }
}
