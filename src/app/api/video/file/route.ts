import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const OUTPUT_DIR = 'D:\\1-SPLICER\\9-CODIGO\\6-tools\\comfyui\\output\\producao';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const name = searchParams.get('name');
  if (!name) return NextResponse.json({ error: 'name required' }, { status: 400 });

  const filePath = path.join(OUTPUT_DIR, path.basename(name)); // basename previne path traversal
  if (!fs.existsSync(filePath)) return NextResponse.json({ error: 'not found' }, { status: 404 });

  const buffer = fs.readFileSync(filePath);
  return new Response(buffer, {
    headers: {
      'Content-Type': 'video/mp4',
      'Content-Disposition': `attachment; filename="${path.basename(filePath)}"`,
      'Content-Length': String(buffer.length),
    },
  });
}
