'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  useReactTable, getCoreRowModel, flexRender,
  type ColumnDef,
} from '@tanstack/react-table';
import { useVirtualizer } from '@tanstack/react-virtual';
import {
  ArrowLeft, Search, Music, RefreshCw,
  ChevronLeft, ChevronRight,
} from 'lucide-react';
import Link from 'next/link';

// ── Types ─────────────────────────────────────────────────────────────────────

interface MidiItem {
  id: number;
  stem: string;
  pack: string;
  key_full: string | null;
  tonic: string | null;
  mode: string | null;
  bpm: number | null;
  n_notes: number | null;
  n_chords: number | null;
  pitch_lo: number | null;
  pitch_hi: number | null;
  avg_interval: number | null;
  main_duration: string | null;
  scale_notes: string | null;
  relPath: string;
}

interface Stats {
  total: number;
  ok: number;
  errors: number;
  topKeys: { key_full: string; n: number }[];
  topModes: { mode: string; n: number }[];
  topPacks: { pack: string; n: number }[];
}

// ── Constants ─────────────────────────────────────────────────────────────────

const NOTE_COLORS: Record<string, string> = {
  C: 'text-red-400', 'C#': 'text-rose-400',
  D: 'text-orange-400', 'D#': 'text-amber-400',
  E: 'text-yellow-400', F: 'text-lime-400',
  'F#': 'text-green-400', G: 'text-emerald-400',
  'G#': 'text-teal-400', A: 'text-cyan-400',
  'A#': 'text-blue-400', B: 'text-violet-400',
};

const MODE_COLORS: Record<string, string> = {
  major:          'text-yellow-300',
  minor:          'text-violet-300',
  dorian:         'text-sky-300',
  phrygian:       'text-rose-300',
  mixolydian:     'text-lime-300',
  'harmonic minor': 'text-purple-300',
};

// ── Column definitions ────────────────────────────────────────────────────────

const columns: ColumnDef<MidiItem>[] = [
  {
    id: 'stem',
    header: 'Nome',
    accessorKey: 'stem',
    size: 260,
    cell: ({ row }) => (
      <span className="font-mono text-[11px] text-gray-300 truncate block" title={row.original.stem}>
        {row.original.stem}
      </span>
    ),
  },
  {
    id: 'pack',
    header: 'Pack',
    accessorKey: 'pack',
    size: 160,
    cell: ({ getValue }) => (
      <span className="text-[11px] text-gray-500 truncate block">{getValue() as string}</span>
    ),
  },
  {
    id: 'key',
    header: 'Tom',
    size: 80,
    cell: ({ row }) => {
      const tonic = row.original.tonic;
      const mode  = row.original.mode;
      if (!tonic) return <span className="text-gray-700">—</span>;
      return (
        <span className={`text-xs font-bold ${NOTE_COLORS[tonic] ?? 'text-gray-300'}`}>
          {tonic}{mode === 'minor' ? 'm' : ''}
        </span>
      );
    },
  },
  {
    id: 'mode',
    header: 'Modo',
    accessorKey: 'mode',
    size: 110,
    cell: ({ getValue }) => {
      const m = getValue() as string | null;
      if (!m) return <span className="text-gray-700">—</span>;
      return <span className={`text-[11px] ${MODE_COLORS[m] ?? 'text-gray-400'}`}>{m}</span>;
    },
  },
  {
    id: 'bpm',
    header: 'BPM',
    accessorKey: 'bpm',
    size: 60,
    cell: ({ getValue }) => {
      const v = getValue() as number | null;
      return v ? <span className="text-[11px] text-lime-400 font-mono">{v}</span> : <span className="text-gray-700">—</span>;
    },
  },
  {
    id: 'n_notes',
    header: 'Notas',
    accessorKey: 'n_notes',
    size: 60,
    cell: ({ getValue }) => {
      const v = getValue() as number | null;
      return v ? <span className="text-[11px] text-gray-400">{v}</span> : <span className="text-gray-700">—</span>;
    },
  },
  {
    id: 'n_chords',
    header: 'Acordes',
    accessorKey: 'n_chords',
    size: 70,
    cell: ({ getValue }) => {
      const v = getValue() as number | null;
      return v ? <span className="text-[11px] text-gray-400">{v}</span> : <span className="text-gray-700">—</span>;
    },
  },
  {
    id: 'main_duration',
    header: 'Duração',
    accessorKey: 'main_duration',
    size: 70,
    cell: ({ getValue }) => {
      const v = getValue() as string | null;
      return v ? <span className="text-[11px] text-gray-500">{v}</span> : <span className="text-gray-700">—</span>;
    },
  },
  {
    id: 'scale_notes',
    header: 'Escala',
    accessorKey: 'scale_notes',
    size: 150,
    cell: ({ getValue }) => {
      const v = getValue() as string | null;
      if (!v) return <span className="text-gray-700">—</span>;
      return (
        <span className="font-mono text-[10px] text-gray-600 tracking-wide">{v}</span>
      );
    },
  },
];

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function MidiCatalogPage() {
  const [items, setItems]     = useState<MidiItem[]>([]);
  const [total, setTotal]     = useState(0);
  const [stats, setStats]     = useState<Stats | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');
  const [page, setPage]       = useState(0);
  const limit = 200;

  // Filters
  const [q, setQ]           = useState('');
  const [key, setKey]       = useState('');
  const [mode, setMode]     = useState('');
  const [bpmMin, setBpmMin] = useState('');
  const [bpmMax, setBpmMax] = useState('');
  const [pack, setPack]     = useState('');

  const tableContainerRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async (pg: number) => {
    setLoading(true);
    setError('');
    const params = new URLSearchParams({ page: String(pg), limit: String(limit) });
    if (q)      params.set('q', q);
    if (key)    params.set('key', key);
    if (mode)   params.set('mode', mode);
    if (bpmMin) params.set('bpm_min', bpmMin);
    if (bpmMax) params.set('bpm_max', bpmMax);
    if (pack)   params.set('pack', pack);

    try {
      const r = await fetch(`/api/midi-catalog?${params}`);
      const d = await r.json();
      if (!r.ok) throw new Error(d.error ?? 'Erro');
      setItems(d.items);
      setTotal(d.total);
      setPage(pg);
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }, [q, key, mode, bpmMin, bpmMax, pack]);

  const loadStats = useCallback(async () => {
    try {
      const r = await fetch('/api/midi-catalog?stats=1');
      if (r.ok) setStats(await r.json());
    } catch { /* ignore */ }
  }, []);

  useEffect(() => { loadStats(); }, [loadStats]);
  useEffect(() => { load(0); }, [load]);

  // TanStack Table
  const table = useReactTable({
    data: items,
    columns,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    rowCount: total,
  });

  const { rows } = table.getRowModel();

  // Virtual scroll
  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => tableContainerRef.current,
    estimateSize: () => 34,
    overscan: 20,
  });

  const totalPages = Math.ceil(total / limit);

  return (
    <div className="h-screen bg-black text-white flex flex-col overflow-hidden">
      {/* Header */}
      <div className="border-b border-gray-800 px-4 py-3 flex items-center gap-3 shrink-0">
        <Link href="/" className="text-gray-500 hover:text-gray-300 transition-colors">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <Music className="w-4 h-4 text-sky-400" />
        <h1 className="text-sm font-semibold text-gray-200">MIDI Catalog</h1>
        {stats && (
          <span className="text-xs text-gray-600">
            {stats.ok.toLocaleString()} analisados · {stats.errors.toLocaleString()} erros
          </span>
        )}
        {loading && <RefreshCw className="w-3.5 h-3.5 text-gray-600 animate-spin ml-2" />}
        <span className="ml-auto text-xs text-gray-600">
          {total.toLocaleString()} resultados
        </span>
      </div>

      {/* Filters */}
      <div className="border-b border-gray-800/60 px-4 py-2 flex items-center gap-2 shrink-0 flex-wrap">
        {/* Search */}
        <div className="flex items-center gap-1.5 bg-gray-900 border border-gray-700/40 rounded px-2.5 py-1.5 w-48">
          <Search className="w-3 h-3 text-gray-600 shrink-0" />
          <input
            className="flex-1 bg-transparent text-xs text-gray-300 outline-none placeholder:text-gray-700"
            placeholder="stem / pack..."
            value={q}
            onChange={e => setQ(e.target.value)}
          />
        </div>

        {/* Key */}
        <select
          value={key}
          onChange={e => setKey(e.target.value)}
          className="text-xs bg-gray-900 border border-gray-700/40 text-gray-400 rounded px-2 py-1.5 outline-none"
        >
          <option value="">Tom (todos)</option>
          {['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'].map(n => (
            <option key={n} value={n}>{n}</option>
          ))}
        </select>

        {/* Mode */}
        <select
          value={mode}
          onChange={e => setMode(e.target.value)}
          className="text-xs bg-gray-900 border border-gray-700/40 text-gray-400 rounded px-2 py-1.5 outline-none"
        >
          <option value="">Modo (todos)</option>
          {['major','minor','dorian','phrygian','mixolydian','harmonic minor'].map(m => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>

        {/* BPM range */}
        <div className="flex items-center gap-1">
          <input
            type="number" placeholder="BPM min" value={bpmMin}
            onChange={e => setBpmMin(e.target.value)}
            className="w-20 text-xs bg-gray-900 border border-gray-700/40 text-gray-400 rounded px-2 py-1.5 outline-none"
          />
          <span className="text-gray-700 text-xs">–</span>
          <input
            type="number" placeholder="max" value={bpmMax}
            onChange={e => setBpmMax(e.target.value)}
            className="w-16 text-xs bg-gray-900 border border-gray-700/40 text-gray-400 rounded px-2 py-1.5 outline-none"
          />
        </div>

        {/* Pack search */}
        <input
          type="text" placeholder="Pack..." value={pack}
          onChange={e => setPack(e.target.value)}
          className="w-36 text-xs bg-gray-900 border border-gray-700/40 text-gray-400 rounded px-2 py-1.5 outline-none"
        />

        {/* Stats: top keys */}
        {stats && (
          <div className="ml-auto flex items-center gap-1.5">
            {stats.topKeys.slice(0, 6).map(k => (
              <button
                key={k.key_full}
                onClick={() => setKey(k.key_full.split(' ')[0])}
                className="text-[10px] px-1.5 py-0.5 rounded bg-gray-900 border border-gray-700/30 text-gray-500 hover:text-gray-300 hover:border-gray-600 transition-colors"
              >
                {k.key_full} <span className="opacity-40">{k.n}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Error */}
      {error && (
        <div className="px-4 py-2 bg-red-950/30 border-b border-red-900/30 text-xs text-red-400">
          {error}
        </div>
      )}

      {/* Table */}
      <div ref={tableContainerRef} className="flex-1 overflow-auto">
        <table className="w-full border-collapse text-left" style={{ minWidth: 1000 }}>
          <thead className="sticky top-0 z-10 bg-gray-950 border-b border-gray-800">
            {table.getHeaderGroups().map(hg => (
              <tr key={hg.id}>
                {hg.headers.map(h => (
                  <th
                    key={h.id}
                    style={{ width: h.getSize() }}
                    className="px-3 py-2 text-[10px] uppercase tracking-wide text-gray-600 font-medium whitespace-nowrap"
                  >
                    {flexRender(h.column.columnDef.header, h.getContext())}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody style={{ height: `${virtualizer.getTotalSize()}px`, position: 'relative' }}>
            {virtualizer.getVirtualItems().map(vRow => {
              const row = rows[vRow.index];
              return (
                <tr
                  key={row.id}
                  style={{
                    position: 'absolute',
                    top: 0,
                    transform: `translateY(${vRow.start}px)`,
                    width: '100%',
                    display: 'flex',
                  }}
                  className="border-b border-gray-900/60 hover:bg-gray-900/40 transition-colors"
                  title={row.original.relPath}
                >
                  {row.getVisibleCells().map(cell => (
                    <td
                      key={cell.id}
                      style={{ width: cell.column.getSize(), flexShrink: 0 }}
                      className="px-3 py-2 overflow-hidden"
                    >
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>

        {!loading && items.length === 0 && !error && (
          <div className="flex flex-col items-center justify-center py-16 text-gray-700 gap-2">
            <Music className="w-8 h-8 opacity-30" />
            <p className="text-sm">
              {stats?.ok === 0
                ? 'DB ainda vazio — rode: python midi_catalog.py scan'
                : 'Nenhum MIDI com esses filtros'}
            </p>
          </div>
        )}
      </div>

      {/* Pagination */}
      <div className="border-t border-gray-800 px-4 py-2.5 flex items-center gap-3 shrink-0 bg-gray-950">
        <button
          onClick={() => load(page - 1)}
          disabled={page === 0 || loading}
          className="text-gray-600 hover:text-gray-300 disabled:opacity-30 transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <span className="text-xs text-gray-600">
          Página {page + 1} de {totalPages} · {total.toLocaleString()} MIDIs
        </span>
        <button
          onClick={() => load(page + 1)}
          disabled={page >= totalPages - 1 || loading}
          className="text-gray-600 hover:text-gray-300 disabled:opacity-30 transition-colors"
        >
          <ChevronRight className="w-4 h-4" />
        </button>

        {/* Mode stats */}
        {stats && (
          <div className="ml-auto flex items-center gap-3">
            {stats.topModes.slice(0, 4).map(m => (
              <button
                key={m.mode}
                onClick={() => setMode(mode === m.mode ? '' : m.mode)}
                className={`text-[10px] transition-colors ${
                  mode === m.mode
                    ? `${MODE_COLORS[m.mode] ?? 'text-gray-300'} font-medium`
                    : 'text-gray-700 hover:text-gray-500'
                }`}
              >
                {m.mode} <span className="opacity-50">{m.n}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
