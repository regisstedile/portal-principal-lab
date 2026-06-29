import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const STATUS_PATH = path.join(
  'D:\\1-SPLICER\\9-CODIGO\\6-tools\\comfyui\\output\\producao',
  'status.json'
);
const OUTPUT_DIR = 'D:\\1-SPLICER\\9-CODIGO\\6-tools\\comfyui\\output\\producao';

export async function GET() {
  try {
    if (!fs.existsSync(STATUS_PATH)) {
      return NextResponse.json({ fase: 0, fase_nome: 'Aguardando início', progresso: 0, finalizado: false, cenas: [], log: [] });
    }
    const raw = fs.readFileSync(STATUS_PATH, 'utf-8');
    const status = JSON.parse(raw);

    // Se finalizado, adiciona URL relativa do vídeo
    if (status.video_path && fs.existsSync(status.video_path)) {
      const filename = path.basename(status.video_path);
      status.video_url = `/api/video/file?name=${encodeURIComponent(filename)}`;
    }

    return NextResponse.json(status);
  } catch {
    return NextResponse.json({ fase: 0, fase_nome: 'Erro ao ler status', progresso: 0, finalizado: false, cenas: [], log: [] });
  }
}

export async function DELETE() {
  // Reset status
  try {
    if (fs.existsSync(STATUS_PATH)) fs.unlinkSync(STATUS_PATH);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false });
  }
}
