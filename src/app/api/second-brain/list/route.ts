import { NextRequest, NextResponse } from 'next/server';
import { access } from 'fs/promises';
import { getBrainRoot, scanBrainFiles, type BrainFile, type BrainFolder } from '@/lib/second-brain';
import { guardLocalApi } from '@/lib/local-api';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const blocked = guardLocalApi(request);
  if (blocked) return blocked;
  try {
    await access(getBrainRoot());
    const files = await scanBrainFiles();
    const folderMap = new Map<string, BrainFile[]>();
    for (const file of files) {
      const group = folderMap.get(file.folder) ?? [];
      group.push(file);
      folderMap.set(file.folder, group);
    }

    const folders: BrainFolder[] = Array.from(folderMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([name, folderFiles]) => ({
        name,
        files: folderFiles.sort((a, b) => a.name.localeCompare(b.name)),
      }));
    return NextResponse.json({ folders, total: files.length });
  } catch (error) {
    console.error('Falha ao listar o segundo cerebro', error);
    return NextResponse.json({ error: 'Pasta do segundo cerebro indisponivel' }, { status: 500 });
  }
}
