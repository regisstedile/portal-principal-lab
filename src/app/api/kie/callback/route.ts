import { NextRequest, NextResponse } from 'next/server';

// In-memory store (funciona em prod single-instance; use Redis para múltiplas instâncias)
export const kieResults = new Map<string, any>();

export async function POST(req: NextRequest) {
  try {
    const data = await req.json();
    console.log('[KIE CALLBACK]', JSON.stringify(data));
    // KIE envia taskId + dados da música gerada
    const taskId = data?.taskId ?? data?.data?.task_id ?? data?.task_id ?? data?.data?.[0]?.taskId;
    if (taskId) {
      kieResults.set(taskId, { ...data, receivedAt: Date.now() });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: true });
  }
}

export async function GET() {
  const entries: Record<string, any> = {};
  kieResults.forEach((v, k) => { entries[k] = v; });
  return NextResponse.json(entries);
}
