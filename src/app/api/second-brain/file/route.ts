import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { parseSections, readBrainFile } from '@/lib/second-brain';
import { guardLocalApi } from '@/lib/local-api';

const requestSchema = z.object({ id: z.string().min(1).max(500) });

export async function POST(req: NextRequest) {
  const blocked = guardLocalApi(req);
  if (blocked) return blocked;
  try {
    const { id } = requestSchema.parse(await req.json());
    const content = await readBrainFile(id);
    return NextResponse.json({ content, sections: parseSections(content) });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Identificador de arquivo invalido' }, { status: 400 });
    }
    const message = error instanceof Error ? error.message : '';
    const status = message.includes('fora') || message.includes('invalido') ? 403 : 404;
    return NextResponse.json({ error: status === 403 ? message : 'Arquivo nao encontrado' }, { status });
  }
}
