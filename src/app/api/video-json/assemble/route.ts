import { NextRequest, NextResponse } from 'next/server';
import { execFileSync, execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import type { VideoComposition } from '@/lib/types/video-composition';

export const maxDuration = 300;

function hasAudioStream(filePath: string) {
  try {
    const output = execFileSync('ffprobe', [
      '-v', 'error', '-select_streams', 'a:0', '-show_entries', 'stream=index', '-of', 'csv=p=0', filePath,
    ], { encoding: 'utf8', timeout: 15_000 });
    return output.trim().length > 0;
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  const composition: VideoComposition = await req.json();
  const { scenes, output, global_audio = [], project_dir } = composition;

  if (!scenes?.length) {
    return NextResponse.json({ error: 'scenes vazio' }, { status: 400 });
  }

  const resolve = (p: string) =>
    path.isAbsolute(p) ? p : path.join(project_dir ?? '', p);

  // 1. Build concat list — check each clip exists
  const missing: string[] = [];
  const concatLines: string[] = [];

  for (const scene of scenes) {
    const clipPath = resolve(scene.clip);
    if (!fs.existsSync(clipPath)) {
      missing.push(`${scene.id}: ${clipPath}`);
    } else {
      concatLines.push(`file '${clipPath.replace(/\\/g, '/')}'`);
    }
  }

  if (missing.length) {
    return NextResponse.json({ error: 'Clips ausentes', missing }, { status: 422 });
  }
  const sourceHasAudio = hasAudioStream(resolve(scenes[0].clip));

  // 2. Write temp concat file
  const tmpConcat = path.join(project_dir ?? process.cwd(), '_concat_tmp.txt');
  fs.writeFileSync(tmpConcat, concatLines.join('\n'), 'utf8');

  // 3. Resolve output path
  const outPath = path.isAbsolute(output.path) ? output.path : resolve(output.path);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });

  // 4. Total duration
  const totalMs = scenes.reduce((s, c) => s + c.duration_ms, 0);
  const totalSec = (totalMs / 1000).toFixed(2);

  // 5. Build ffmpeg audio inputs + filter_complex
  const inputs: string[] = [`-f concat -safe 0 -i "${tmpConcat.replace(/\\/g, '/')}"`];
  const filterParts: string[] = [];
  let audioCount = 0;

  for (const track of global_audio) {
    const src = resolve(track.source);
    if (!fs.existsSync(src)) continue;

    const idx = audioCount + 1;
    inputs.push(`-i "${src.replace(/\\/g, '/')}"`);

    const vol = track.volume ?? 1.0;
    const fadeOutSec = track.fade_out_ms ? (track.fade_out_ms / 1000).toFixed(3) : '0';
    const fadeStart = (parseFloat(totalSec) - parseFloat(fadeOutSec)).toFixed(3);

    let af = `[${idx}:a]volume=${vol}`;
    if (track.fade_in_ms) af += `,afade=t=in:st=0:d=${(track.fade_in_ms / 1000).toFixed(3)}`;
    if (track.fade_out_ms) af += `,afade=t=out:st=${fadeStart}:d=${fadeOutSec}`;
    if (track.offset_ms) af += `,adelay=${track.offset_ms}|${track.offset_ms}`;
    af += `[a${idx}]`;

    filterParts.push(af);
    audioCount++;
  }

  let audioArgs = '';
  if (audioCount > 0) {
    const generatedInputs = Array.from({ length: audioCount }, (_, i) => `[a${i + 1}]`);
    const mixLabels = sourceHasAudio ? ['[a0]', ...generatedInputs] : generatedInputs;
    const fc = [
      ...(sourceHasAudio ? ['[0:a]anull[a0]'] : []),
      ...filterParts,
      `${mixLabels.join('')}amix=inputs=${mixLabels.length}:normalize=0[aout]`,
    ].join('; ');
    audioArgs = `-filter_complex "${fc}" -map 0:v -map "[aout]"`;
  } else {
    audioArgs = sourceHasAudio ? '-map 0:v -map 0:a' : '-map 0:v -an';
  }

  const [w, h] = (output.resolution ?? '1920x1080').split('x');
  const fps = output.fps ?? 24;

  const cmd = [
    'ffmpeg -y',
    inputs.join(' '),
    audioArgs,
    `-vf "fps=${fps},scale=${w}:${h}:force_original_aspect_ratio=decrease,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2"`,
    `-c:v libx264 -preset fast -crf 22`,
    `-c:a aac -b:a 192k`,
    `-t ${totalSec}`,
    `"${outPath.replace(/\\/g, '/')}"`,
  ].join(' ');

  try {
    execSync(cmd, { stdio: 'pipe', timeout: 240_000 });
    fs.unlinkSync(tmpConcat);

    const size = fs.statSync(outPath).size;
    return NextResponse.json({
      ok: true,
      output: outPath,
      size_mb: (size / 1024 / 1024).toFixed(1),
      duration_s: totalSec,
    });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: 'ffmpeg falhou', details: msg.slice(0, 500) }, { status: 500 });
  }
}
