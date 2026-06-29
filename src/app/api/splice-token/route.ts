import { NextRequest, NextResponse } from 'next/server';
import { guardLocalApi } from '@/lib/local-api';
import fs from 'fs';
import path from 'path';

const TOKEN_FILE = path.join(process.cwd(), '.splice-token');

export async function GET(req: NextRequest) {
  const blocked = guardLocalApi(req);
  if (blocked) return blocked;

  try {
    const token = fs.readFileSync(TOKEN_FILE, 'utf8').trim();
    if (!token) return NextResponse.json({ token: null });
    return NextResponse.json({ token, chars: token.length });
  } catch {
    return NextResponse.json({ token: null });
  }
}

export async function DELETE(req: NextRequest) {
  const blocked = guardLocalApi(req);
  if (blocked) return blocked;

  try {
    fs.unlinkSync(TOKEN_FILE);
  } catch { /* already gone */ }
  return NextResponse.json({ ok: true });
}
