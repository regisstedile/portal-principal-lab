import { NextRequest, NextResponse } from 'next/server';
import { kieResults } from '../callback/route';

export async function GET(req: NextRequest) {
  const taskId = req.nextUrl.searchParams.get('taskId');
  if (!taskId) return NextResponse.json({ error: 'taskId required' }, { status: 400 });

  const result = kieResults.get(taskId);
  if (!result) return NextResponse.json({ status: 'pending' });

  return NextResponse.json({ status: 'complete', data: result });
}
