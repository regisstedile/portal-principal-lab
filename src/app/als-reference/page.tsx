'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { marked } from 'marked';
import { BookOpen, CheckCircle2, Clock, ChevronRight, FileCode2, Layers, Music2, Wand2, Zap, Database, GitBranch, ArrowRight } from 'lucide-react';

// ─── Types ────────────────────────────────────────────────────────────────────
interface Doc {
  name: string;
  title: string;
  category: string;
  status: 'done' | 'pending';
  description: string;
  lines: number;
  size: number;
  mtime: string;
}

interface Stats {
  done: number;
  total: number;
  totalLines: number;
}

// ─── Constants ────────────────────────────────────────────────────────────────
const CAT_COLORS: Record<string, string> = {
  estrutura:  'bg-lime-900/40 text-lime-300 border-lime-700/40',
  clips:      'bg-blue-900/40 text-blue-300 border-blue-700/40',
  mixer:      'bg-violet-900/40 text-violet-300 border-violet-700/40',
  devices:    'bg-amber-900/40 text-amber-300 border-amber-700/40',
  automation: 'bg-rose-900/40 text-rose-300 border-rose-700/40',
  meta:       'bg-gray-800/60 text-gray-300 border-gray-600/40',
};

const CAT_ICONS: Record<string, React.ElementType> = {
  estrutura:  Layers,
  clips:      Music2,
  mixer:      Wand2,
  devices:    Database,
  automation: Zap,
  meta:       FileCode2,
};

const PIPELINE = [
  { label: 'Knowledge\nFactory', sub: 'Cursos + Livros', color: 'text-blue-400 border-blue-700/50 bg-blue-900/20' },
  { label: 'SongSpec', sub: 'JSON schema', color: 'text-violet-400 border-violet-700/50 bg-violet-900/20' },
  { label: 'MIDI', sub: 'KeyTracks + Notes', color: 'text-lime-400 border-lime-700/50 bg-lime-900/20' },
  { label: 'ALS Builder', sub: 'Micro-builders', color: 'text-amber-400 border-amber-700/50 bg-amber-900/20' },
  { label: 'Ableton', sub: 'Golden Format', color: 'text-rose-400 border-rose-700/50 bg-rose-900/20' },
];

const PHASES = [
  { label: 'A', title: 'Engenharia Reversa', desc: '80% do esforço — documentar o formato completo', color: 'border-lime-500/40 bg-lime-900/10' },
  { label: 'B', title: 'Micro-builders', desc: '1 track → 1 clip → 4 notas → abrir no Live', color: 'border-blue-500/40 bg-blue-900/10' },
  { label: 'C', title: 'Geração Musical', desc: 'Knowledge Graph → SongSpec → ALS completo', color: 'border-violet-500/40 bg-violet-900/10' },
];

// ─── Component ────────────────────────────────────────────────────────────────
export default function AlsReferencePage() {
  const [docs, setDocs] = useState<Doc[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [selected, setSelected] = useState<Doc | null>(null);
  const [content, setContent] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [loadingDoc, setLoadingDoc] = useState(false);

  useEffect(() => {
    setLoading(true);
    fetch('/api/als-reference')
      .then(r => r.json())
      .then(d => { setDocs(d.docs ?? []); setStats(d.stats ?? null); })
      .finally(() => setLoading(false));
  }, []);

  const loadDoc = useCallback(async (doc: Doc) => {
    if (doc.status === 'pending') return;
    setSelected(doc);
    setContent('');
    setLoadingDoc(true);
    const r = await fetch(`/api/als-reference?doc=${encodeURIComponent(doc.name)}`);
    const d = await r.json();
    setContent(d.content ?? '');
    setLoadingDoc(false);
  }, []);

  const grouped = docs.reduce<Record<string, Doc[]>>((acc, d) => {
    (acc[d.category] ??= []).push(d);
    return acc;
  }, {});

  const progress = stats ? Math.round((stats.done / stats.total) * 100) : 0;
  const renderedHtml = useMemo(() => content ? marked(content) as string : '', [content]);

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 pt-16">
      <div className="max-w-7xl mx-auto px-4 py-8">

        {/* ── Header ── */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <BookOpen className="w-6 h-6 text-lime-400" />
            <h1 className="text-2xl font-bold text-white">ALS Reference</h1>
            <span className="px-2 py-0.5 text-xs rounded-full bg-lime-900/40 border border-lime-700/40 text-lime-300">
              Fase A — Engenharia Reversa
            </span>
          </div>
          <p className="text-gray-400 text-sm">Documentação completa do formato Ableton Live (.als) extraída do Golden Reference</p>
        </div>

        {/* ── Pipeline ── */}
        <div className="mb-8 p-4 rounded-2xl bg-gray-900/50 border border-gray-800/60">
          <p className="text-xs text-gray-500 uppercase tracking-wider mb-4 font-semibold">Arquitetura da Plataforma</p>
          <div className="flex items-center gap-2 flex-wrap">
            {PIPELINE.map((node, i) => (
              <div key={i} className="flex items-center gap-2">
                <div className={`px-3 py-2 rounded-xl border text-sm font-medium ${node.color} text-center min-w-[90px]`}>
                  <div className="font-bold whitespace-pre-line leading-tight">{node.label}</div>
                  <div className="text-xs opacity-60 mt-0.5">{node.sub}</div>
                </div>
                {i < PIPELINE.length - 1 && <ArrowRight className="w-4 h-4 text-gray-600 shrink-0" />}
              </div>
            ))}
          </div>
        </div>

        {/* ── Fases ── */}
        <div className="grid grid-cols-3 gap-3 mb-8">
          {PHASES.map((ph) => (
            <div key={ph.label} className={`p-4 rounded-xl border ${ph.color}`}>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-bold px-1.5 py-0.5 rounded bg-gray-800 text-gray-300">Fase {ph.label}</span>
                <span className="font-semibold text-sm text-white">{ph.title}</span>
              </div>
              <p className="text-xs text-gray-400">{ph.desc}</p>
            </div>
          ))}
        </div>

        {/* ── Stats ── */}
        {stats && (
          <div className="grid grid-cols-4 gap-3 mb-8">
            <div className="p-4 rounded-xl bg-gray-900/60 border border-gray-800/50">
              <div className="text-2xl font-bold text-lime-400">{stats.done}/{stats.total}</div>
              <div className="text-xs text-gray-500 mt-1">Docs completos</div>
            </div>
            <div className="p-4 rounded-xl bg-gray-900/60 border border-gray-800/50">
              <div className="text-2xl font-bold text-blue-400">{progress}%</div>
              <div className="text-xs text-gray-500 mt-1">Progresso</div>
              <div className="mt-2 h-1.5 bg-gray-800 rounded-full overflow-hidden">
                <div className="h-full bg-blue-500 rounded-full transition-all" style={{ width: `${progress}%` }} />
              </div>
            </div>
            <div className="p-4 rounded-xl bg-gray-900/60 border border-gray-800/50">
              <div className="text-2xl font-bold text-violet-400">{stats.totalLines.toLocaleString()}</div>
              <div className="text-xs text-gray-500 mt-1">Linhas documentadas</div>
            </div>
            <div className="p-4 rounded-xl bg-gray-900/60 border border-gray-800/50">
              <div className="text-2xl font-bold text-amber-400">1108</div>
              <div className="text-xs text-gray-500 mt-1">Node types mapeados</div>
            </div>
          </div>
        )}

        {/* ── Main layout: doc list + viewer ── */}
        <div className="flex gap-4 min-h-[600px]">

          {/* Doc list */}
          <div className="w-80 shrink-0 space-y-4">
            {loading ? (
              <div className="text-center text-gray-600 py-12 text-sm">Carregando...</div>
            ) : (
              Object.entries(grouped).map(([cat, catDocs]) => {
                const Icon = CAT_ICONS[cat] ?? FileCode2;
                return (
                  <div key={cat}>
                    <div className="flex items-center gap-2 px-1 mb-2">
                      <Icon className="w-3.5 h-3.5 text-gray-600" />
                      <span className="text-xs font-semibold text-gray-600 uppercase tracking-wider">{cat}</span>
                    </div>
                    <div className="space-y-1">
                      {catDocs.map(doc => {
                        const isSelected = selected?.name === doc.name;
                        const isDone = doc.status === 'done';
                        return (
                          <button
                            key={doc.name}
                            onClick={() => loadDoc(doc)}
                            disabled={!isDone}
                            className={`w-full text-left px-3 py-2.5 rounded-xl border transition-all ${
                              isSelected
                                ? 'bg-lime-900/30 border-lime-700/50 text-lime-300'
                                : isDone
                                  ? 'bg-gray-900/50 border-gray-800/50 hover:border-gray-700/60 hover:bg-gray-900/80 text-gray-300'
                                  : 'bg-gray-900/20 border-gray-800/30 text-gray-600 cursor-not-allowed'
                            }`}
                          >
                            <div className="flex items-center gap-2 mb-1">
                              {isDone
                                ? <CheckCircle2 className="w-3.5 h-3.5 text-lime-500 shrink-0" />
                                : <Clock className="w-3.5 h-3.5 text-gray-600 shrink-0" />
                              }
                              <span className="font-medium text-sm flex-1">{doc.title}</span>
                              {isSelected && <ChevronRight className="w-3 h-3 text-lime-400" />}
                            </div>
                            <p className="text-xs text-gray-500 leading-snug pl-5">{doc.description}</p>
                            {isDone && doc.lines > 0 && (
                              <div className="pl-5 mt-1">
                                <span className="text-xs text-gray-700">{doc.lines} linhas</span>
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Doc viewer */}
          <div className="flex-1 rounded-2xl border border-gray-800/60 bg-gray-900/40 overflow-hidden">
            {!selected ? (
              <div className="flex flex-col items-center justify-center h-full text-center py-20">
                <BookOpen className="w-12 h-12 text-gray-700 mb-4" />
                <p className="text-gray-500 text-sm">Selecione um documento</p>
                <p className="text-gray-700 text-xs mt-1">Clique em qualquer doc completo para visualizar</p>
              </div>
            ) : loadingDoc ? (
              <div className="flex items-center justify-center h-full">
                <div className="text-gray-500 text-sm">Carregando...</div>
              </div>
            ) : (
              <div className="h-full overflow-y-auto">
                <div className="px-8 py-6">
                  {/* Doc header */}
                  <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-800/60">
                    <span className={`px-2 py-0.5 text-xs rounded-full border ${CAT_COLORS[selected.category] ?? 'bg-gray-800 text-gray-400'}`}>
                      {selected.category}
                    </span>
                    <span className="text-gray-600 text-xs font-mono">{selected.name}</span>
                    {selected.lines > 0 && <span className="text-gray-700 text-xs ml-auto">{selected.lines} linhas</span>}
                  </div>
                  {/* Markdown */}
                  <div
                    className="prose prose-invert prose-sm max-w-none
                      prose-headings:text-white prose-headings:font-bold
                      prose-h1:text-xl prose-h2:text-base prose-h3:text-sm
                      prose-p:text-gray-300 prose-p:leading-relaxed
                      prose-code:text-lime-300 prose-code:bg-gray-900/80 prose-code:px-1 prose-code:rounded prose-code:text-xs prose-code:before:content-none prose-code:after:content-none
                      prose-pre:bg-gray-950 prose-pre:border prose-pre:border-gray-800/60 prose-pre:rounded-xl prose-pre:text-xs
                      prose-strong:text-white
                      prose-table:text-sm prose-th:text-gray-300 prose-td:text-gray-400
                      prose-a:text-lime-400 prose-a:no-underline hover:prose-a:underline
                      prose-hr:border-gray-800
                      prose-li:text-gray-300
                    "
                    dangerouslySetInnerHTML={{ __html: renderedHtml }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── Golden Reference badge ── */}
        <div className="mt-6 p-4 rounded-xl bg-gray-900/40 border border-gray-800/40 flex items-center gap-4">
          <GitBranch className="w-5 h-5 text-amber-400 shrink-0" />
          <div>
            <p className="text-sm font-medium text-white">Golden Reference</p>
            <p className="text-xs text-gray-500">PML - Breaks - Colors (Live 11.1.1) — 27 tracks, 110.735 nós XML, 1108 tipos distintos</p>
          </div>
          <div className="ml-auto text-xs font-mono text-gray-700">
            D:\...\03-REFERENCIAS\PML - Breaks - Colors
          </div>
        </div>

      </div>
    </div>
  );
}
