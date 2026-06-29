import { NextRequest, NextResponse } from 'next/server';
import { guardLocalApi } from '@/lib/local-api';
import fs from 'fs';
import path from 'path';

const INVENTARIO_DIR = 'H:\\2-ABLETON\\_INVENTARIO';

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (const ch of line) {
    if (ch === '"') { inQuotes = !inQuotes; }
    else if (ch === ',' && !inQuotes) { result.push(current); current = ''; }
    else { current += ch; }
  }
  result.push(current);
  return result;
}

function parseCSV(text: string): Record<string, string>[] {
  const lines = text.replace(/\r/g, '').split('\n').filter(l => l.trim());
  if (lines.length < 2) return [];
  const headers = parseCSVLine(lines[0]);
  return lines.slice(1).map(line => {
    const values = parseCSVLine(line);
    return Object.fromEntries(headers.map((h, i) => [h, values[i] ?? '']));
  });
}

function findLatestFile(dir: string, prefix: string, ext: string): string | null {
  if (!fs.existsSync(dir)) return null;
  const files = fs.readdirSync(dir)
    .filter(f => f.startsWith(prefix) && f.endsWith(ext))
    .sort().reverse();
  return files[0] ? path.join(dir, files[0]) : null;
}

export async function GET(req: NextRequest) {
  const blocked = guardLocalApi(req);
  if (blocked) return blocked;

  const inventarioPath = findLatestFile(INVENTARIO_DIR, 'inventario_', '.csv');
  if (!inventarioPath) {
    return NextResponse.json({ error: 'Inventário não encontrado em H:\\2-ABLETON\\_INVENTARIO' }, { status: 404 });
  }

  const raw = fs.readFileSync(inventarioPath, 'utf-8');
  const items = parseCSV(raw);

  // Load enriched CSV (descriptions, URLs)
  const enrichedPath = findLatestFile(INVENTARIO_DIR, 'packs_enriched_', '.csv');
  const enrichedMap = new Map<string, Record<string, string>>();
  if (enrichedPath) {
    for (const row of parseCSV(fs.readFileSync(enrichedPath, 'utf-8'))) {
      enrichedMap.set(row.raw_name ?? '', row);
    }
  }

  // Load images JSON (og:image scraped separately)
  const imagesPath = findLatestFile(INVENTARIO_DIR, 'packs_images_', '.json');
  const imageMap: Record<string, string> = {};
  if (imagesPath) {
    try {
      Object.assign(imageMap, JSON.parse(fs.readFileSync(imagesPath, 'utf-8')));
    } catch { /* ignore */ }
  }

  const result = items.map(item => {
    const nome    = item.nome ?? '';
    const enriched = enrichedMap.get(nome);
    return {
      categoria:       item.categoria ?? '',
      nome,
      tipo:            item.tipo ?? '',
      tamanho_mb:      parseFloat((item.tamanho_mb ?? '0').replace(',', '.')) || 0,
      top_url:         enriched?.top_url         ?? '',
      top_title:       enriched?.top_title       ?? '',
      top_description: enriched?.top_description ?? '',
      search_name:     enriched?.search_name     ?? '',
      image_url:       imageMap[nome]            ?? '',
    };
  });

  const stats = {
    total: result.length,
    por_categoria: Object.fromEntries(
      [...new Set(result.map(r => r.categoria))].map(cat => [
        cat, result.filter(r => r.categoria === cat).length,
      ])
    ),
    por_tipo: Object.fromEntries(
      [...new Set(result.map(r => r.tipo))].map(tipo => [
        tipo, result.filter(r => r.tipo === tipo).length,
      ])
    ),
    inventario_file: path.basename(inventarioPath),
    enriched_file:   enrichedPath ? path.basename(enrichedPath) : null,
    images_file:     imagesPath   ? path.basename(imagesPath)   : null,
  };

  return NextResponse.json({ items: result, stats });
}
