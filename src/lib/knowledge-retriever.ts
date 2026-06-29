import fs from 'fs';
import path from 'path';

// ── Types ─────────────────────────────────────────────────────────────────────

export interface AdviceItem {
  chunk_id:   number;
  book:       string;       // short: "Lakatos A."
  heading:    string;
  is_primary: boolean;      // engine_candidates[0] === engine
  advice:     string;       // engine_knowledge[engine] — already engine-specific
}

export interface RetrievedEngine {
  engine:             string;
  chunk_count:        number;
  sources:            string[];
  advice_items:       AdviceItem[];
  primary_concepts:   string[];
  primary_techniques: string[];
  primary_rules:      string[];
}

export interface KnowledgeSummary {
  chunks_loaded:     number;
  engines_available: string[];
  books_used:        string[];
  by_engine:         Record<string, RetrievedEngine>;
}

interface RawEntry {
  chunk_id:          number;
  book:              string;
  heading:           string;
  engine_candidates: string[];
  status:            string;
  knowledge: {
    key_concepts:     string[];
    techniques:       string[];
    rules:            string[];
    engine_knowledge: Record<string, string>;
    tags:             string[];
    summary:          string;
  } | null;
}

// ── Loader (module-level, re-reads on each call — file is ~100 KB) ────────────

function load(filePath: string): Record<string, RawEntry> | null {
  try {
    return JSON.parse(fs.readFileSync(path.resolve(filePath), 'utf-8'));
  } catch {
    return null;
  }
}

function dedup(arr: string[]): string[] {
  return [...new Set(arr.map(s => s.trim()).filter(Boolean))];
}

function bookShort(full: string): string {
  return full.split(' - ')[0].trim();
}

// ── Core retrieval ────────────────────────────────────────────────────────────

function _retrieveByEngine(
  raw: Record<string, RawEntry>,
  engine: string,
  limit = 8,
): RetrievedEngine | null {
  const target = engine.toLowerCase();
  const items: AdviceItem[]        = [];
  const primaryConcepts:   string[] = [];
  const primaryTechniques: string[] = [];
  const primaryRules:      string[] = [];
  const sources: Set<string>        = new Set();

  for (const entry of Object.values(raw)) {
    if (entry.status !== 'success' || !entry.knowledge) continue;

    const engMap  = entry.knowledge.engine_knowledge ?? {};
    const matched = Object.entries(engMap).find(([e]) => e.toLowerCase() === target);
    if (!matched) continue;

    const [, advice] = matched;
    if (!advice?.trim()) continue;

    const book    = bookShort(entry.book);
    const primary = (entry.engine_candidates?.[0] ?? '').toLowerCase() === target;
    sources.add(book);

    items.push({ chunk_id: entry.chunk_id, book, heading: entry.heading, is_primary: primary, advice });

    if (primary) {
      primaryConcepts.push(...(entry.knowledge.key_concepts   ?? []));
      primaryTechniques.push(...(entry.knowledge.techniques   ?? []));
      primaryRules.push(...(entry.knowledge.rules             ?? []));
    }
  }

  if (!items.length) return null;

  items.sort((a, b) => (b.is_primary ? 1 : 0) - (a.is_primary ? 1 : 0));

  return {
    engine,
    chunk_count:        items.length,
    sources:            [...sources],
    advice_items:       items.slice(0, limit),
    primary_concepts:   dedup(primaryConcepts).slice(0, limit),
    primary_techniques: dedup(primaryTechniques).slice(0, limit),
    primary_rules:      dedup(primaryRules).slice(0, limit),
  };
}

/**
 * Retrieve knowledge for a specific engine.
 * Sorts: primary chunks first (engine_candidates[0] === engine), then secondary.
 * Uses engine_knowledge[engine] — engine-specific text, not generic key_concepts.
 */
export function retrieveByEngine(
  filePath: string,
  engine: string,
  limit = 8,
): RetrievedEngine | null {
  const raw = load(filePath);
  if (!raw) return null;
  return _retrieveByEngine(raw, engine, limit);
}

/**
 * Retrieve all engines. Loads JSON once — no N+1.
 */
export function retrieveAll(
  filePath: string,
  limit = 8,
): KnowledgeSummary | null {
  const raw = load(filePath);
  if (!raw) return null;

  const entries = Object.values(raw).filter(e => e.status === 'success' && e.knowledge);

  const engineNames = new Set<string>();
  for (const e of entries) {
    for (const eng of Object.keys(e.knowledge!.engine_knowledge ?? {})) {
      engineNames.add(eng);
    }
  }

  const booksUsed = new Set<string>();
  for (const e of entries) booksUsed.add(bookShort(e.book));

  const byEngine: Record<string, RetrievedEngine> = {};
  for (const eng of [...engineNames].sort()) {
    const result = _retrieveByEngine(raw, eng, limit);
    if (result) byEngine[eng] = result;
  }

  return {
    chunks_loaded:     entries.length,
    engines_available: [...engineNames].sort(),
    books_used:        [...booksUsed],
    by_engine:         byEngine,
  };
}

/**
 * Build a knowledge_prompt string for injection into LLM prompts.
 * Token-budgeted: stops when totalChars > budgetChars.
 * Uses engine_knowledge texts — actionable, engine-specific.
 */
export function buildKnowledgePrompt(
  summary: KnowledgeSummary,
  engines?: string[],          // if omitted, uses all available
  budgetChars = 1500,
): string {
  const targetEngines = engines ?? summary.engines_available;
  const parts: string[] = [];
  let used = 0;

  for (const eng of targetEngines) {
    const d = summary.by_engine[eng];
    if (!d || !d.advice_items.length) continue;

    // Top advice: primary first (already sorted), take best 2
    const top = d.advice_items.slice(0, 2).map(a => a.advice).join(' ');
    const fragment = `${eng}: ${top}`;

    if (used + fragment.length > budgetChars) break;
    parts.push(fragment);
    used += fragment.length + 3; // 3 for " | "
  }

  return parts.join(' | ');
}
