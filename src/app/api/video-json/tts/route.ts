import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  const { scene, projectDir } = await req.json();

  if (!scene?.tts?.text) {
    return NextResponse.json({ error: 'scene.tts.text é obrigatório' }, { status: 400 });
  }

  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: 'ELEVENLABS_API_KEY não configurada' }, { status: 500 });
  }

  const { text, voice_id = 'pNInz6obpgDQGcFmaJgB', model = 'eleven_multilingual_v2' } = scene.tts;

  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice_id}`, {
    method: 'POST',
    headers: { 'xi-api-key': apiKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text,
      model_id: model,
      voice_settings: { stability: 0.5, similarity_boost: 0.75, style: 0.3, use_speaker_boost: true },
    }),
  });

  if (!r.ok) {
    const err = await r.text();
    return NextResponse.json({ error: `ElevenLabs TTS: ${err}` }, { status: r.status });
  }

  const buf = Buffer.from(await r.arrayBuffer());

  // Save to disk if output_file + project_dir defined
  if (scene.tts.output_file && projectDir) {
    try {
      const dest = path.isAbsolute(scene.tts.output_file)
        ? scene.tts.output_file
        : path.join(projectDir, scene.tts.output_file);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, buf);
    } catch { /* non-fatal */ }
  }

  return new NextResponse(buf, {
    headers: {
      'Content-Type': 'audio/mpeg',
      'Content-Disposition': `attachment; filename="tts-${scene.id}.mp3"`,
    },
  });
}
