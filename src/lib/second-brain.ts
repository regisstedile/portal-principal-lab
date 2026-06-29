import path from 'path';
import { readdir, readFile, stat } from 'fs/promises';

const DEFAULT_BRAIN_ROOT = 'D:\\1-SPLICER\\9-CODIGO\\6-tools\\second-brain\\data\\rewrites';
export const DEFAULT_PIPELINE_INPUT = 'D:\\1-SPLICER\\9-CODIGO\\6-tools\\video-tools\\kie-pipeline\\input';

export interface BrainFile {
  id: string;
  name: string;
  folder: string;
  size: number;
}

export interface BrainFolder {
  name: string;
  files: BrainFile[];
}

export interface BrainSection {
  id: string;
  title: string;
  level: number;
  content: string;
  charCount: number;
}

export function getBrainRoot() {
  return path.resolve(process.env.SECOND_BRAIN_ROOT || DEFAULT_BRAIN_ROOT);
}

export function getPipelineInput() {
  return path.resolve(process.env.KIE_PIPELINE_INPUT || DEFAULT_PIPELINE_INPUT);
}

export function resolveBrainFile(id: string) {
  if (!id || path.isAbsolute(id) || id.includes('\0')) {
    throw new Error('Identificador de arquivo invalido');
  }

  const root = getBrainRoot();
  const target = path.resolve(root, id.replaceAll('/', path.sep));
  const relative = path.relative(root, target);
  if (relative.startsWith('..') || path.isAbsolute(relative) || path.extname(target).toLowerCase() !== '.md') {
    throw new Error('Arquivo fora do segundo cerebro');
  }
  return target;
}

export async function scanBrainFiles(dir = getBrainRoot(), baseFolder = ''): Promise<BrainFile[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const groups = await Promise.all(entries.map(async entry => {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const folder = baseFolder ? `${baseFolder}/${entry.name}` : entry.name;
      return scanBrainFiles(fullPath, folder);
    }
    if (!entry.isFile() || path.extname(entry.name).toLowerCase() !== '.md') return [];

    const fileStat = await stat(fullPath);
    const id = path.relative(getBrainRoot(), fullPath).replaceAll('\\', '/');
    return [{
      id,
      name: entry.name.replace(/__guia-referencia\.md$/i, '').replaceAll('_', ' '),
      folder: baseFolder || '(raiz)',
      size: fileStat.size,
    }];
  }));
  return groups.flat();
}

export async function readBrainFile(id: string) {
  return readFile(resolveBrainFile(id), 'utf8');
}

export function parseSections(markdown: string): BrainSection[] {
  const sections: BrainSection[] = [];
  let current: Omit<BrainSection, 'content' | 'charCount'> | null = {
    id: 'section-1',
    title: 'Introducao',
    level: 1,
  };
  let contentLines: string[] = [];
  let sectionIndex = 1;

  const flush = () => {
    if (!current) return;
    const content = contentLines.join('\n').trim();
    if (content.length > 20) sections.push({ ...current, content, charCount: content.length });
  };

  for (const line of markdown.split(/\r?\n/)) {
    const heading = line.match(/^(#{1,3})\s+(.+?)\s*$/);
    if (heading) {
      flush();
      sectionIndex += 1;
      current = {
        id: `section-${sectionIndex}`,
        title: heading[2],
        level: heading[1].length,
      };
      contentLines = [];
    } else if (current) {
      contentLines.push(line);
    }
  }
  flush();

  return sections;
}

export function safeOutputName(value: string) {
  const normalized = value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
  const safe = normalized.replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 100);
  return safe || `script-${Date.now()}`;
}
