import { NextRequest, NextResponse } from 'next/server';
import path from 'path';
import { mkdir, open } from 'fs/promises';
import { z } from 'zod';
import { getPipelineInput, safeOutputName } from '@/lib/second-brain';
import { guardLocalApi } from '@/lib/local-api';

const requestSchema = z.object({
  script: z.string().trim().min(1).max(100000),
  name: z.string().trim().min(1).max(200),
  language: z.enum(['pt', 'ru', 'en', 'es']),
});

export async function POST(req: NextRequest) {
  const blocked = guardLocalApi(req);
  if (blocked) return blocked;
  try {
    const input = requestSchema.parse(await req.json());
    const outputDir = getPipelineInput();
    await mkdir(outputDir, { recursive: true });
    const baseName = `${safeOutputName(input.name)}_${input.language}`;
    let fileName = `${baseName}.txt`;
    for (let version = 2; ; version += 1) {
      try {
        const handle = await open(path.join(outputDir, fileName), 'wx');
        try {
          await handle.writeFile(`${input.script.trim()}\n`, 'utf8');
        } finally {
          await handle.close();
        }
        break;
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
        fileName = `${baseName}_v${version}.txt`;
      }
    }
    return NextResponse.json({ fileName });
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: 'Dados de exportacao invalidos' }, { status: 400 });
    console.error('Falha ao exportar para o pipeline', error);
    return NextResponse.json({ error: 'Nao foi possivel gravar na pasta do pipeline' }, { status: 500 });
  }
}
