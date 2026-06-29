import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  const { scene, projectDir } = await req.json();

  if (!scene?.sfx?.prompt) {
    return NextResponse.json({ error: 'scene.sfx.prompt é obrigatório' }, { status: 400 });
  }

  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: 'ELEVENLABS_API_KEY não configurada' }, { status: 500 });
  }

  const durationSec = Math.min(22, Math.max(1, Math.round((scene.sfx.duration_ms ?? 5000) / 1000)));

  const r = await fetch('https://api.elevenlabs.io/v1/sound-generation', {
    method: 'POST',
    headers: { 'xi-api-key': apiKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text: scene.sfx.prompt,
      duration_seconds: durationSec,
      prompt_influence: 0.3,
    }),
  });

  if (!r.ok) {
    const err = await r.text();
    return NextResponse.json({ error: `ElevenLabs SFX: ${err}` }, { status: r.status });
  }

  const buf = Buffer.from(await r.arrayBuffer());

  if (scene.sfx.output_file && projectDir) {
    try {
      const dest = path.isAbsolute(scene.sfx.output_file)
        ? scene.sfx.output_file
        : path.join(projectDir, scene.sfx.output_file);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, buf);
    } catch { /* non-fatal */ }
  }

  return new NextResponse(buf, {
    headers: {
      'Content-Type': 'audio/mpeg',
      'Content-Disposition': `attachment; filename="sfx-${scene.id}.mp3"`,
    },
  });
}
