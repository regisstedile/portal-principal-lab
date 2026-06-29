import { NextResponse } from 'next/server';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

const OUTPUT_DIR = 'D:\\1-SPLICER\\9-CODIGO\\6-tools\\comfyui\\output\\producao';
const PYTHON     = 'C:\\Users\\Admin\\anaconda3\\envs\\comfyui\\python.exe';
const SCRIPT     = 'D:\\1-SPLICER\\9-CODIGO\\6-tools\\comfyui\\producao_video.py';

export async function POST(req: Request) {
  try {
    const { briefing, roteiro, tipo, dryRun } = await req.json();

    fs.mkdirSync(OUTPUT_DIR, { recursive: true });

    // Salva briefing + roteiro no disco para o Python consumir
    const payload = { briefing: { ...briefing, tipo, cenas: roteiro.cenas.length, duracao: roteiro.duracao ?? 30, ratio: briefing.ratio ?? '16:9' }, roteiro };
    const payloadPath = path.join(OUTPUT_DIR, 'web_payload.json');
    fs.writeFileSync(payloadPath, JSON.stringify(payload, null, 2), 'utf-8');

    // Status inicial
    const statusPath = path.join(OUTPUT_DIR, 'status.json');
    fs.writeFileSync(statusPath, JSON.stringify({
      fase: 1, fase_nome: 'Iniciando pipeline...', progresso: 2,
      cenas: roteiro.cenas.map((c: { numero: number }) => ({ numero: c.numero, status: 'pending' })),
      log: ['Pipeline iniciado via web UI'],
      finalizado: false, video_path: null, erro: null,
    }, null, 2), 'utf-8');

    const args = [SCRIPT, '--briefing', payloadPath, '--sim', '--skip-roteiro'];
    if (dryRun) args.push('--dry-run');

    const proc = spawn(PYTHON, args, {
      detached: true,
      stdio: ['ignore', 'ignore', 'ignore'],
    });
    proc.unref();

    return NextResponse.json({ ok: true, jobId: Date.now() });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
