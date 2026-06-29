import { NextResponse } from 'next/server';
import fs from 'fs';

const DATA_FILE = 'D:/1-SPLICER/9-CODIGO/2-music/01-ABLETON/ABLETON_XML_REFERENCE/GOLDEN_REFERENCE_DATA.json';

export async function GET() {
  if (!fs.existsSync(DATA_FILE)) {
    return NextResponse.json({ error: 'data not found' }, { status: 404 });
  }
  const raw = fs.readFileSync(DATA_FILE, 'utf-8');
  return NextResponse.json(JSON.parse(raw));
}
