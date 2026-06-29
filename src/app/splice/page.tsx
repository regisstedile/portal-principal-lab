'use client';

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  ArrowLeft, Search, RefreshCw, Play, Pause, X,
  Shuffle, Music, ChevronDown, Radio, Database,
  Settings, Download, Check, Eye, EyeOff, Star, Plus,
  Sparkles, Radar, FolderOpen, Copy, SkipBack, SkipForward, Volume2, Repeat,
} from 'lucide-react';
import Link from 'next/link';
import { useDownloadManager } from '@/lib/use-download-manager';
import { useFavorites } from '@/lib/use-favorites';
import type { DlItem } from '@/lib/use-download-manager';
import type { FavItem, FavCollection } from '@/lib/use-favorites';

// ── Types ──────────────────────────────────────────────────────────────────────

interface AssetFile  { uuid: string; path: string; asset_file_type_slug: string; url: string; }
interface AssetTag   { uuid: string; label: string; }
interface TagSummary { count: number; tag: { uuid: string; label: string; taxonomy: { name: string }; }; }
interface PackAsset  { uuid: string; name: string; permalink_slug: string; files: AssetFile[]; }
interface SampleAsset {
  uuid: string; name: string; bpm?: number; key?: string; chord_type?: string;
  duration: number; asset_category_slug: 'loop' | 'oneshot' | null;
  tags: AssetTag[]; files: AssetFile[]; parents: { items: PackAsset[] };
}
interface LocalSample {
  id: number; filename: string; path: string; relPath: string;
  instrument: string | null; bpm: number | null; key: string | null;
  key_scale: string | null; energy: number | null; duration: number | null;
  chord: string | null;
}
interface ClapHit {
  id: number; filename: string; path: string;
  instrument: string | null; bpm: number | null;
  key: string | null; key_scale: string | null;
  energy: number | null; similarity: number; key_display: string | null;
}
interface DbStats {
  topInst:   { instrument: string; n: number }[];
  topKeys:   { key: string; n: number }[];
  topGenres: { style_folder: string; n: number }[];
}
type SortType      = 'popularity' | 'relevance' | 'recency' | 'random' | 'bpm' | 'duration';
type LocalSortType = 'id_asc' | 'bpm_asc' | 'bpm_desc' | 'filename_asc' | 'duration_asc' | 'energy_desc';
type DataSource    = 'splice' | 'local';

function getId(item: SampleAsset | LocalSample): string { return 'uuid' in item ? item.uuid : String(item.id); }
function getAudioUrl(item: SampleAsset | LocalSample): string { return 'uuid' in item ? (item.files?.[0]?.url ?? '') : item.relPath; }

// ── Constants ──────────────────────────────────────────────────────────────────

const BPM_SLIDER_MIN = 60;
const BPM_SLIDER_MAX = 220;
const NOTES = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'] as const;
const BPM_PRESETS = [
  { label: '120', min: 118, max: 122 }, { label: '125', min: 123, max: 127 },
  { label: '128', min: 126, max: 130 }, { label: '130', min: 128, max: 132 },
  { label: '138', min: 136, max: 140 }, { label: '145', min: 143, max: 147 },
  { label: '150', min: 148, max: 152 }, { label: '160', min: 158, max: 162 },
  { label: '174', min: 172, max: 176 },
];
const SPLICE_SORTS: { value: SortType; label: string }[] = [
  { value: 'popularity', label: 'Popular'   },
  { value: 'relevance',  label: 'Relevante' },
  { value: 'recency',    label: 'Recente'   },
  { value: 'random',     label: 'Aleatório' },
  { value: 'bpm',        label: 'BPM'       },
  { value: 'duration',   label: 'Duração'   },
];
const LOCAL_SORTS: { value: LocalSortType; label: string }[] = [
  { value: 'id_asc',       label: 'Padrão'   },
  { value: 'bpm_asc',      label: 'BPM ↑'    },
  { value: 'bpm_desc',     label: 'BPM ↓'    },
  { value: 'energy_desc',  label: 'Energia ↓'},
  { value: 'filename_asc', label: 'Nome A→Z' },
  { value: 'duration_asc', label: 'Duração'  },
];
const GENRES = [
  { key: '1-MELODIC',     label: 'Melodic'      },
  { key: '2-PROGRESSIVE', label: 'Progressive'  },
  { key: '3-AFRO',        label: 'Afro/Deep'    },
  { key: '4-INDIE',       label: 'Indie'        },
  { key: '5-ORGANIC',     label: 'Organic'      },
  { key: '6-TECH',        label: 'Tech House'   },
] as const;

// Instrument → color
const INSTR_COLORS: Record<string, string> = {
  kick:  'text-red-400 bg-red-950/50 border-red-800/50',
  snare: 'text-orange-400 bg-orange-950/50 border-orange-800/50',
  hat:   'text-yellow-400 bg-yellow-950/50 border-yellow-800/50',
  perc:  'text-amber-400 bg-amber-950/50 border-amber-800/50',
  bass:  'text-blue-400 bg-blue-950/50 border-blue-800/50',
  synth: 'text-violet-400 bg-violet-950/50 border-violet-800/50',
  pad:   'text-purple-400 bg-purple-950/50 border-purple-800/50',
  lead:  'text-cyan-400 bg-cyan-950/50 border-cyan-800/50',
  vocal: 'text-pink-400 bg-pink-950/50 border-pink-800/50',
  fx:    'text-green-400 bg-green-950/50 border-green-800/50',
  loop:  'text-teal-400 bg-teal-950/50 border-teal-800/50',
  chord: 'text-indigo-400 bg-indigo-950/50 border-indigo-800/50',
};

function instrColorClass(instr: string | null): string {
  if (!instr) return 'text-gray-600 bg-gray-900 border-gray-800';
  const lower = instr.toLowerCase();
  for (const [key, cls] of Object.entries(INSTR_COLORS)) {
    if (lower.includes(key)) return cls;
  }
  return 'text-gray-500 bg-gray-900 border-gray-800';
}

const GQL_QUERY = `query SamplesSearch($query:String,$order:SortOrder=DESC,$sort:AssetSortType=popularity,$random_seed:String,$tags:[ID],$key:String,$chord_type:String,$min_bpm:Int,$max_bpm:Int,$limit:Int=50,$asset_category_slug:AssetCategorySlug,$page:Int=1){assetsSearch(filter:{legacy:true,published:true,asset_type_slug:sample,query:$query,tag_ids:$tags,key:$key,chord_type:$chord_type,min_bpm:$min_bpm,max_bpm:$max_bpm,asset_category_slug:$asset_category_slug}pagination:{page:$page,limit:$limit}sort:{sort:$sort,order:$order,random_seed:$random_seed}){items{...on IAsset{uuid name tags{uuid label}files{uuid path asset_file_type_slug url}asset_prices{amount currency}}...on IAssetChild{parents(filter:{asset_type_slug:pack}){items{...on PackAsset{uuid name permalink_slug files{uuid path asset_file_type_slug url}}}}}...on SampleAsset{bpm chord_type key duration uuid name asset_category_slug}}tag_summary{count tag{uuid label taxonomy{name}}}pagination_metadata{currentPage totalPages}response_metadata{records}}}`;

// ── Helpers ────────────────────────────────────────────────────────────────────

function fmtKey(key?: string | null, chord?: string | null) {
  if (!key) return '—';
  return chord === 'minor' ? `${key}m` : key;
}
function fmtDur(ms: number) {
  const s = Math.round(ms / 1000);
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
function fmtN(n: number) { return n >= 1000 ? `${(n / 1000).toFixed(0)}k` : String(n); }
function randomSeed() { return Math.floor(Math.random() * Number.MAX_SAFE_INTEGER).toString(); }
function useDebounce<T>(val: T, ms = 400): T {
  const [d, setD] = useState(val);
  useEffect(() => { const t = setTimeout(() => setD(val), ms); return () => clearTimeout(t); }, [val, ms]);
  return d;
}

// ── Toast ──────────────────────────────────────────────────────────────────────

type ToastEntry = { id: number; msg: string; type: 'ok' | 'err' | 'info' };

function ToastContainer({ toasts }: { toasts: ToastEntry[] }) {
  if (!toasts.length) return null;
  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 pointer-events-none">
      {toasts.map(t => (
        <div key={t.id} className={`flex items-center gap-2 px-3 py-2 rounded-lg shadow-lg text-[11px] font-medium animate-in fade-in slide-in-from-bottom-2 duration-200 ${
          t.type === 'ok'  ? 'bg-emerald-900/90 text-emerald-300 border border-emerald-700/60' :
          t.type === 'err' ? 'bg-red-900/90 text-red-300 border border-red-700/60' :
                             'bg-gray-800/90 text-gray-300 border border-gray-700/60'
        }`}>
          {t.type === 'ok' ? '✓' : t.type === 'err' ? '✕' : 'ℹ'} {t.msg}
        </div>
      ))}
    </div>
  );
}

let _toastId = 0;
function useToasts() {
  const [toasts, setToasts] = useState<ToastEntry[]>([]);
  const add = useCallback((msg: string, type: ToastEntry['type'] = 'ok') => {
    const id = ++_toastId;
    setToasts(prev => [...prev, { id, msg, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 3000);
  }, []);
  return { toasts, add };
}

// ── Settings hook ──────────────────────────────────────────────────────────────

function useSpliceSettings() {
  const [token,  setTokenState] = useState('');
  const [source, setSource]     = useState<'file' | 'manual' | ''>('');
  useEffect(() => {
    const stored = localStorage.getItem('splice_auth_token') ?? '';
    if (stored) { setTokenState(stored); setSource('manual'); return; }
    fetch('/api/splice-token').then(r => r.json()).then(d => {
      if (d.token) { setTokenState(d.token); setSource('file'); }
    }).catch(() => {});
  }, []);
  const setToken = (v: string) => {
    setTokenState(v); setSource('manual');
    if (v) localStorage.setItem('splice_auth_token', v);
    else   localStorage.removeItem('splice_auth_token');
  };
  return { token, setToken, source };
}

// ── Settings Dialog ────────────────────────────────────────────────────────────

function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button onClick={() => onChange(!on)}
      className={`relative w-9 h-5 rounded-full transition-colors shrink-0 ${on ? 'bg-violet-600' : 'bg-gray-700'}`}>
      <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform shadow ${on ? 'translate-x-4' : 'translate-x-0.5'}`} />
    </button>
  );
}

function SettingsDialog({ onClose, token, setToken, source, mp3DelayCut, setMp3DelayCut, loopDefault, setLoopDefault }: {
  onClose: () => void; token: string; setToken: (v: string) => void; source: 'file' | 'manual' | '';
  mp3DelayCut: boolean; setMp3DelayCut: (v: boolean) => void;
  loopDefault: boolean; setLoopDefault: (v: boolean) => void;
}) {
  const [draft, setDraft] = useState(token);
  const [vis,   setVis]   = useState(false);
  const [saved, setSaved] = useState(false);
  function save() { setToken(draft.trim()); setSaved(true); setTimeout(() => setSaved(false), 1800); }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="bg-gray-900 border border-gray-700 rounded-xl w-full max-w-md mx-4 shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-800">
          <h2 className="text-sm font-semibold text-gray-200">Configurações do Splice</h2>
          <button onClick={onClose} className="text-gray-600 hover:text-gray-300"><X className="w-4 h-4" /></button>
        </div>
        <div className="px-5 py-4 space-y-4">
          {/* Token */}
          <div>
            <label className="block text-[11px] text-gray-500 mb-1.5">Bearer Token</label>
            <div className="flex items-center gap-1.5">
              <input type={vis ? 'text' : 'password'} value={draft} onChange={e => setDraft(e.target.value)}
                placeholder="cole aqui o token do Splice..."
                className="flex-1 bg-gray-800 border border-gray-700 text-xs text-gray-300 rounded px-3 py-2 outline-none placeholder:text-gray-700 font-mono" />
              <button onClick={() => setVis(v => !v)} className="text-gray-600 hover:text-gray-400 p-1">
                {vis ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            </div>
            {draft && (
              <p className="text-[10px] text-gray-600 mt-1">
                {draft.length} chars · {draft.startsWith('eyJ') ? '✓ JWT válido' : 'formato desconhecido'}
                {source === 'file' && !localStorage.getItem('splice_auth_token') && (
                  <span className="ml-2 text-emerald-500">· .splice-token</span>
                )}
              </p>
            )}
          </div>
          <div className="bg-gray-800/60 border border-gray-700/60 rounded-lg p-3 text-[10px] text-gray-500 space-y-1.5">
            <p className="text-gray-400 font-medium">Como obter:</p>
            <ol className="space-y-1 list-decimal list-inside">
              <li>splice.com → F12 → Network</li>
              <li>Recarregue, clique em qualquer request</li>
              <li>Header <span className="font-mono text-gray-300">Authorization: Bearer ey...</span></li>
            </ol>
          </div>
          {/* Player settings */}
          <div className="border-t border-gray-800 pt-4 space-y-3">
            <p className="text-[11px] text-gray-500 font-medium">Player</p>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] text-gray-300">Corte de delay MP3</p>
                <p className="text-[10px] text-gray-600">Pula 26ms no início dos previews Splice (encoder delay)</p>
              </div>
              <Toggle on={mp3DelayCut} onChange={setMp3DelayCut} />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] text-gray-300">Loop por padrão</p>
                <p className="text-[10px] text-gray-600">Ativa loop automático ao iniciar reprodução</p>
              </div>
              <Toggle on={loopDefault} onChange={setLoopDefault} />
            </div>
          </div>
        </div>
        <div className="flex items-center justify-between px-5 py-3 border-t border-gray-800">
          {token && <button onClick={() => { setDraft(''); setToken(''); }} className="text-[11px] text-red-500 hover:text-red-400">Remover token</button>}
          <div className="flex items-center gap-2 ml-auto">
            <button onClick={onClose} className="text-[11px] text-gray-600 hover:text-gray-400 px-3 py-1.5">Cancelar</button>
            <button onClick={save} className="flex items-center gap-1.5 text-[11px] bg-violet-600 hover:bg-violet-500 text-white px-4 py-1.5 rounded transition-colors">
              {saved ? <><Check className="w-3 h-3" /> Salvo!</> : 'Salvar'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── FilterDropdown ─────────────────────────────────────────────────────────────

function FilterDropdown({ label, active, onClear, children }: {
  label: string; active: boolean; onClear?: () => void; children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  return (
    <div ref={ref} className="relative shrink-0">
      <button onClick={() => setOpen(v => !v)}
        className={`flex items-center gap-1 text-[11px] px-2.5 py-1.5 rounded border transition-colors whitespace-nowrap ${
          active
            ? 'text-white border-violet-600/80 bg-violet-900/30 hover:bg-violet-900/50'
            : 'text-gray-400 border-gray-700/50 hover:border-gray-600 hover:text-gray-300 bg-gray-900/40'
        }`}>
        <span>{label}</span>
        {active && onClear ? (
          <span onClick={e => { e.stopPropagation(); onClear(); }}
            className="ml-0.5 text-gray-400 hover:text-red-400 transition-colors">
            <X className="w-2.5 h-2.5" />
          </span>
        ) : (
          <ChevronDown className={`w-2.5 h-2.5 ml-0.5 transition-transform ${open ? 'rotate-180' : ''}`} />
        )}
      </button>
      {open && (
        <div className="absolute top-full left-0 mt-1 z-30 bg-[#111] border border-gray-700/80 rounded-lg shadow-2xl min-w-52 overflow-hidden">
          {children}
        </div>
      )}
    </div>
  );
}

// ── Chip ───────────────────────────────────────────────────────────────────────

function Chip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-gray-800 border border-gray-700/60 text-gray-300 whitespace-nowrap">
      {label}
      <button onClick={onRemove} className="text-gray-600 hover:text-gray-300 ml-0.5 flex items-center">
        <X className="w-2.5 h-2.5" />
      </button>
    </span>
  );
}

// ── WaveformPlayer ─────────────────────────────────────────────────────────────

function useSeededBars(seed: string, count = 40) {
  return useMemo(() => {
    let h = 0;
    for (let i = 0; i < seed.length; i++) h = ((h << 5) - h + seed.charCodeAt(i)) | 0;
    return Array.from({ length: count }, (_, i) => {
      const x = Math.sin((h ^ (i * 2654435761)) * 0.0000001) * 10000;
      return (Math.abs(x) % 1) * 0.82 + 0.08;
    });
  }, [seed, count]);
}

function WaveformPlayer({ seed, src, isPlaying, onPlay, onStop, accent = 'violet', volume = 1, loop = false, waveformUrl, startOffset = 0 }: {
  seed: string; src: string; isPlaying: boolean;
  onPlay: () => void; onStop: () => void;
  accent?: 'violet' | 'emerald'; volume?: number; loop?: boolean;
  waveformUrl?: string; startOffset?: number;
}) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [progress,  setProgress]  = useState(0);
  const [loading,   setLoading]   = useState(false);
  const seedBars = useSeededBars(seed);
  const [realBars, setRealBars]   = useState<number[] | null>(null);

  // Fetch real waveform amplitudes when URL provided
  useEffect(() => {
    if (!waveformUrl) { setRealBars(null); return; }
    setRealBars(null);
    fetch(`/api/splice-waveform?url=${encodeURIComponent(waveformUrl)}`)
      .then(r => r.ok ? r.json() as Promise<number[]> : null)
      .then(data => { if (Array.isArray(data) && data.length > 0) setRealBars(data); })
      .catch(() => {});
  }, [waveformUrl]);

  const bars = realBars ?? seedBars;

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = Math.max(0, Math.min(1, volume));
  }, [volume]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.loop = loop;
  }, [loop]);

  useEffect(() => {
    if (!isPlaying) {
      if (audioRef.current) { audioRef.current.pause(); audioRef.current.src = ''; audioRef.current = null; }
      setProgress(0); setLoading(false);
      return;
    }
    const a = new Audio(src);
    a.volume = Math.max(0, Math.min(1, volume));
    a.loop = loop;
    audioRef.current = a;
    setLoading(true);
    a.oncanplaythrough = () => {
      setLoading(false);
      if (startOffset > 0 && a.duration > startOffset) a.currentTime = startOffset;
      a.play().catch(() => {});
    };
    a.ontimeupdate = () => { if (a.duration > 0) setProgress(a.currentTime / a.duration * 100); };
    a.onended = () => { setProgress(0); onStop(); };
    a.onerror = () => { setLoading(false); onStop(); };
    a.load();
    return () => { a.pause(); a.src = ''; };
  }, [isPlaying, src]); // eslint-disable-line react-hooks/exhaustive-deps

  function handleClick(e: React.MouseEvent<HTMLDivElement>) {
    if (!isPlaying) { onPlay(); return; }
    if (audioRef.current?.duration) {
      const r = e.currentTarget.getBoundingClientRect();
      audioRef.current.currentTime = audioRef.current.duration * ((e.clientX - r.left) / r.width);
    }
  }

  const pastColor = accent === 'emerald' ? 'bg-emerald-500' : 'bg-violet-500';

  return (
    <div onClick={handleClick}
      className="flex items-end gap-px cursor-pointer group h-7 select-none"
      style={{ width: '100%' }}>
      {loading ? (
        <div className="flex-1 flex items-center justify-center">
          <RefreshCw className="w-3 h-3 text-gray-600 animate-spin" />
        </div>
      ) : bars.map((h, i) => {
        const pct  = (i + 1) / bars.length * 100;
        const past = isPlaying && pct <= progress;
        return (
          <div key={i}
            className={`flex-1 rounded-[1px] transition-colors ${
              past      ? pastColor :
              isPlaying ? 'bg-gray-600' :
                          'bg-gray-800 group-hover:bg-gray-700'
            }`}
            style={{ height: `${h * 100}%` }} />
        );
      })}
    </div>
  );
}

// ── DownloadButton ─────────────────────────────────────────────────────────────

type DlManager = ReturnType<typeof useDownloadManager>;

function DownloadButton({ filename, scrambledUrl, dlManager, onToast }: {
  filename: string; scrambledUrl: string; dlManager: DlManager;
  onToast: (msg: string, type: 'ok' | 'err' | 'info') => void;
}) {
  const [myId, setMyId] = useState<string | null>(null);
  const inQueue   = myId ? dlManager.queue.find(d => d.id === myId) ?? null : null;
  const inHistory = myId ? dlManager.history.find(d => d.id === myId) ?? null : null;
  const status    = inQueue?.status ?? inHistory?.status ?? 'idle';

  function download() {
    if (status === 'active' || status === 'queued') return;
    const fn = filename.endsWith('.mp3') ? filename : `${filename}.mp3`;
    const id = dlManager.add(fn, `/api/splice-audio?url=${encodeURIComponent(scrambledUrl)}`);
    setMyId(id);
    onToast(`Fila: ${filename.slice(0, 28)}`, 'info');
    document.body.style.cursor = 'wait';
    setTimeout(() => { document.body.style.cursor = ''; }, 1500);
  }

  return (
    <button onClick={download} title="Download"
      className={`w-6 h-6 rounded flex items-center justify-center shrink-0 transition-colors ${
        status === 'active' ? 'text-violet-400' :
        status === 'queued' ? 'text-amber-400'  :
        status === 'done'   ? 'text-emerald-400':
        status === 'failed' ? 'text-red-400'    :
        'text-gray-700 hover:text-gray-400'
      }`}>
      {status === 'active' ? <RefreshCw className="w-3 h-3 animate-spin" />
        : status === 'done' ? <Check className="w-3 h-3" />
        : <Download className="w-3 h-3" />}
    </button>
  );
}

// ── DownloadManagerPanel ───────────────────────────────────────────────────────

function DownloadManagerPanel({ onClose, queue, history, cancel, retry, clearDone, clearHistory }: {
  onClose: () => void; queue: DlItem[]; history: DlItem[];
  cancel: (id: string) => void; retry: (id: string) => void;
  clearDone: () => void; clearHistory: () => void;
}) {
  const active = queue.filter(d => d.status === 'active' || d.status === 'queued').length;
  return (
    <div className="fixed inset-0 z-40 flex pointer-events-none">
      <div className="flex-1 pointer-events-auto" onClick={onClose} />
      <div className="w-80 bg-gray-950 border-l border-gray-800 flex flex-col shadow-2xl pointer-events-auto overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800 shrink-0">
          <h2 className="text-sm font-semibold text-gray-200 flex items-center gap-2">
            <Download className="w-3.5 h-3.5" /> Downloads
            {active > 0 && <span className="bg-violet-600 text-white text-[9px] rounded-full px-1.5 py-0.5">{active}</span>}
          </h2>
          <div className="flex items-center gap-3">
            {queue.some(d => d.status === 'done' || d.status === 'failed') && (
              <button onClick={clearDone} className="text-[10px] text-gray-600 hover:text-gray-400">Limpar</button>
            )}
            <button onClick={onClose} className="text-gray-600 hover:text-gray-300"><X className="w-3.5 h-3.5" /></button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">
          {queue.length === 0 && history.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 text-gray-700 gap-2">
              <Download className="w-8 h-8 opacity-20" /><p className="text-xs">Nenhum download</p>
            </div>
          )}
          {queue.length > 0 && (
            <div className="px-3 py-3 space-y-2">
              <p className="text-[9px] uppercase tracking-wider text-gray-700 mb-2">Na fila</p>
              {queue.map(d => (
                <div key={d.id} className="bg-gray-900 rounded-lg p-2.5">
                  <div className="flex items-start gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-[11px] text-gray-300 font-mono truncate">{d.filename}</p>
                      <div className="flex items-center gap-2 mt-1.5">
                        {d.status === 'active' && <>
                          <div className="flex-1 h-1 bg-gray-800 rounded-full overflow-hidden">
                            <div className="h-full bg-violet-500 rounded-full transition-all" style={{ width: `${d.progress}%` }} />
                          </div>
                          <span className="text-[9px] text-gray-600 font-mono">{d.progress}%</span>
                        </>}
                        {d.status === 'queued' && <span className="text-[9px] text-amber-500/70">aguardando...</span>}
                        {d.status === 'done'   && <span className="text-[9px] text-emerald-400">✓ concluído</span>}
                        {d.status === 'failed' && <span className="text-[9px] text-red-400">✕ {d.error}</span>}
                      </div>
                    </div>
                    {d.status === 'failed' && (
                      <button onClick={() => retry(d.id)} className="text-gray-600 hover:text-gray-300 shrink-0"><RefreshCw className="w-3 h-3" /></button>
                    )}
                    {(d.status === 'active' || d.status === 'queued') && (
                      <button onClick={() => cancel(d.id)} className="text-gray-600 hover:text-red-400 shrink-0"><X className="w-3 h-3" /></button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
          {history.length > 0 && (
            <div className={`px-3 py-3 ${queue.length > 0 ? 'border-t border-gray-800/50' : ''}`}>
              <div className="flex items-center justify-between mb-2">
                <p className="text-[9px] uppercase tracking-wider text-gray-700">Histórico</p>
                <button onClick={clearHistory} className="text-[9px] text-gray-700 hover:text-gray-500">Limpar</button>
              </div>
              <div className="space-y-1.5">
                {history.map(d => (
                  <div key={d.id} className="flex items-center gap-2">
                    <span className={`text-[9px] shrink-0 ${d.status === 'done' ? 'text-emerald-600' : 'text-red-600'}`}>{d.status === 'done' ? '✓' : '✕'}</span>
                    <span className="text-[10px] text-gray-600 font-mono truncate flex-1">{d.filename}</span>
                    {d.bytes && <span className="text-[9px] text-gray-700 shrink-0">{(d.bytes/1024).toFixed(0)}k</span>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── FavoritesPanel ─────────────────────────────────────────────────────────────

function FavoritesPanel({ onClose, collections, toggleFav, addCollection, exportJSON, totalCount }: {
  onClose: () => void; collections: FavCollection[];
  toggleFav: (item: Omit<FavItem, 'addedAt'>, colId?: string) => void;
  addCollection: (name: string) => string; exportJSON: () => void; totalCount: number;
}) {
  const [activeColId, setActiveColId] = useState('default');
  const [newColName,  setNewColName]  = useState('');
  const [showNewCol,  setShowNewCol]  = useState(false);
  const [panelPlayId, setPanelPlayId] = useState<string | null>(null);
  const activeCol = collections.find(c => c.id === activeColId) ?? collections[0];

  function createCollection() {
    if (!newColName.trim()) return;
    const id = addCollection(newColName.trim());
    setActiveColId(id); setNewColName(''); setShowNewCol(false);
  }

  return (
    <div className="fixed inset-0 z-40 flex pointer-events-none">
      <div className="flex-1 pointer-events-auto" onClick={onClose} />
      <div className="w-80 bg-gray-950 border-l border-gray-800 flex flex-col shadow-2xl pointer-events-auto overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800 shrink-0">
          <h2 className="text-sm font-semibold text-gray-200 flex items-center gap-2">
            <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" /> Favoritos
            {totalCount > 0 && <span className="bg-amber-600 text-white text-[9px] rounded-full px-1.5 py-0.5">{totalCount}</span>}
          </h2>
          <div className="flex items-center gap-3">
            {totalCount > 0 && <button onClick={exportJSON} className="text-[10px] text-gray-600 hover:text-gray-400">JSON</button>}
            <button onClick={onClose} className="text-gray-600 hover:text-gray-300"><X className="w-3.5 h-3.5" /></button>
          </div>
        </div>
        {collections.length > 1 && (
          <div className="flex gap-0.5 px-2 py-1.5 border-b border-gray-800 overflow-x-auto shrink-0">
            {collections.map(c => (
              <button key={c.id} onClick={() => setActiveColId(c.id)}
                className={`text-[10px] px-2 py-0.5 rounded whitespace-nowrap border transition-colors ${c.id === activeColId ? 'bg-amber-600/20 text-amber-400 border-amber-700/40' : 'text-gray-600 hover:text-gray-400 border-transparent'}`}>
                {c.name} ({c.items.length})
              </button>
            ))}
          </div>
        )}
        <div className="flex-1 overflow-y-auto">
          {(!activeCol || activeCol.items.length === 0) && (
            <div className="flex flex-col items-center justify-center py-16 text-gray-700 gap-2">
              <Star className="w-8 h-8 opacity-20" />
              <p className="text-xs">Nenhum favorito</p>
              <p className="text-[10px] text-gray-800 mt-1">Clique ☆ em qualquer sample</p>
            </div>
          )}
          {activeCol?.items.map(item => {
            const audioSrc = item.audioUrl
              ? (item.source === 'splice' ? `/api/splice-audio?url=${encodeURIComponent(item.audioUrl)}` : `/api/samples-audio?path=${encodeURIComponent(item.audioUrl)}`)
              : null;
            const pid       = `${item.source}-${item.id}`;
            const isPlaying = panelPlayId === pid;
            const displayName = item.name.replace(/\.(wav|mp3|aiff?|flac|ogg)$/i, '');
            return (
              <div key={pid} className={`border-b border-gray-900/60 transition-colors ${isPlaying ? 'bg-amber-950/10' : 'hover:bg-gray-900/30'}`}>
                <div className="flex items-center gap-2 px-3 py-2">
                  {audioSrc ? (
                    <button onClick={() => setPanelPlayId(isPlaying ? null : pid)}
                      className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-colors ${isPlaying ? 'bg-amber-600' : 'bg-gray-800 hover:bg-gray-700'}`}>
                      {isPlaying ? <Pause className="w-2.5 h-2.5 text-white" /> : <Play className="w-2.5 h-2.5 text-gray-400 ml-0.5" />}
                    </button>
                  ) : <div className="w-6 h-6 shrink-0" />}
                  <div className="flex-1 min-w-0">
                    <p className="text-[11px] text-gray-300 font-mono truncate">{displayName}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      {item.bpm != null && <span className="text-[9px] text-lime-600 font-mono">{Math.round(item.bpm)}</span>}
                      {item.key && <span className="text-[9px] text-sky-600 font-mono">{item.key}{item.keyScale === 'minor' || item.chordType === 'minor' ? 'm' : ''}</span>}
                      <span className={`text-[8px] px-1 py-px rounded border ${item.source === 'splice' ? 'text-violet-600 border-violet-900' : 'text-emerald-700 border-emerald-900'}`}>{item.source}</span>
                    </div>
                  </div>
                  <button onClick={() => { const { addedAt: _, ...rest } = item; toggleFav(rest); }} className="text-amber-400 hover:text-gray-500 shrink-0">
                    <Star className="w-3 h-3 fill-amber-400" />
                  </button>
                </div>
                {isPlaying && audioSrc && (
                  <div className="px-3 pb-2 pt-1">
                    <WaveformPlayer seed={item.id} src={audioSrc} isPlaying={true} onPlay={() => {}} onStop={() => setPanelPlayId(null)} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <div className="border-t border-gray-800 px-3 py-2 shrink-0">
          {showNewCol ? (
            <div className="flex items-center gap-1.5">
              <input autoFocus value={newColName} onChange={e => setNewColName(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') createCollection(); if (e.key === 'Escape') setShowNewCol(false); }}
                placeholder="nome da coleção..." className="flex-1 text-xs bg-gray-900 border border-gray-700 text-gray-300 rounded px-2 py-1 outline-none placeholder:text-gray-700" />
              <button onClick={createCollection} className="text-[10px] text-violet-400 hover:text-violet-300">OK</button>
              <button onClick={() => setShowNewCol(false)} className="text-gray-600 hover:text-gray-400"><X className="w-3 h-3" /></button>
            </div>
          ) : (
            <button onClick={() => setShowNewCol(true)} className="flex items-center gap-1.5 text-[10px] text-gray-700 hover:text-gray-500">
              <Plus className="w-3 h-3" /> Nova coleção
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ── PackThumb ──────────────────────────────────────────────────────────────────

function PackThumb({ pack, size = 9 }: { pack?: PackAsset; size?: number }) {
  const img  = pack?.files?.find(f => f.asset_file_type_slug === 'artwork_500')?.url ?? pack?.files?.[0]?.url;
  const href = pack?.permalink_slug ? `https://splice.com/sounds/packs/${pack.permalink_slug}` : undefined;
  const cls  = `w-${size} h-${size} rounded object-cover shrink-0 bg-gray-800`;
  if (!img) return <div className={`w-${size} h-${size} rounded bg-gray-800 shrink-0`} />;
  const el = <img src={img} alt={pack?.name ?? ''} loading="lazy" className={cls} title={pack?.name}
    onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />;
  if (!href) return el;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" title={pack?.name}
      className="shrink-0 block hover:ring-1 hover:ring-violet-500 rounded transition-all"
      onClick={e => e.stopPropagation()}>
      {el}
    </a>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────────────

export default function SplicePage() {
  const { token, setToken, source } = useSpliceSettings();
  const { toasts, add: addToast }   = useToasts();
  const dlManager = useDownloadManager();
  const favs      = useFavorites();

  const [showSettings, setShowSettings] = useState(false);
  const [showDlPanel,  setShowDlPanel]  = useState(false);
  const [showFavPanel, setShowFavPanel] = useState(false);
  const [dataSource,   setDataSource]   = useState<DataSource>('splice');
  const [dbStats,      setDbStats]      = useState<DbStats | null>(null);

  function toggleDlPanel()  { setShowDlPanel(v => !v); setShowFavPanel(false); }
  function toggleFavPanel() { setShowFavPanel(v => !v); setShowDlPanel(false); }

  // CLAP semantic search
  const [clapQ,       setClapQ]       = useState('');
  const [clapMode,    setClapMode]    = useState<'text' | 'similar' | null>(null);
  const [clapRef,     setClapRef]     = useState('');
  const [clapHits,    setClapHits]    = useState<ClapHit[]>([]);
  const [clapLoading, setClapLoading] = useState(false);
  const [clapError,   setClapError]   = useState('');

  async function runClapText(query: string) {
    if (!query.trim()) return;
    setClapLoading(true); setClapError(''); setClapHits([]); setClapMode('text'); setClapRef(query);
    try {
      const r = await fetch(`/api/clap?action=text&q=${encodeURIComponent(query)}&top=30${instrument ? `&instrument=${encodeURIComponent(instrument)}` : ''}`);
      const d = await r.json();
      if (!r.ok) throw new Error(d.error ?? 'Erro');
      setClapHits(d.results ?? []);
    } catch (e) { setClapError(String(e)); }
    finally { setClapLoading(false); }
  }

  async function runClapSimilar(id: number, filename: string) {
    setClapLoading(true); setClapError(''); setClapHits([]); setClapMode('similar'); setClapRef(filename);
    try {
      const r = await fetch(`/api/clap?action=similar&id=${id}&top=30${instrument ? `&instrument=${encodeURIComponent(instrument)}` : ''}`);
      const d = await r.json();
      if (!r.ok) throw new Error(d.error ?? 'Erro');
      setClapHits(d.similar ?? []);
    } catch (e) { setClapError(String(e)); }
    finally { setClapLoading(false); }
  }

  function closeClapPanel() { setClapMode(null); setClapHits([]); setClapQ(''); }

  // Load DB stats when switching to local
  useEffect(() => {
    if (dataSource !== 'local' || dbStats) return;
    fetch('/api/samples-db?stats=1').then(r => r.json()).then(setDbStats).catch(() => {});
  }, [dataSource, dbStats]);

  // Shared filters
  const [q,      setQ]      = useState('');
  const [key,    setKey]    = useState('');
  const [bpmMin,   setBpmMin]   = useState('');
  const [bpmMax,   setBpmMax]   = useState('');
  const [bpmExact, setBpmExact] = useState(false);
  const dQ = useDebounce(q);

  const [playingId, setPlayingId] = useState<string | null>(null);
  const [playerVolume,  setPlayerVolume]  = useState(1);
  const [loopEnabled,   setLoopEnabled]   = useState(false);
  const [mp3DelayCut,   setMp3DelayCutSt] = useState(true);
  const [loopDefault,   setLoopDefaultSt] = useState(false);

  useEffect(() => {
    setMp3DelayCutSt(localStorage.getItem('player_mp3_delay') !== 'false');
    const ld = localStorage.getItem('player_loop_default') === 'true';
    setLoopDefaultSt(ld);
    setLoopEnabled(ld);
  }, []);

  function setMp3DelayCut(v: boolean) { setMp3DelayCutSt(v); localStorage.setItem('player_mp3_delay', String(v)); }
  function setLoopDefault(v: boolean)  { setLoopDefaultSt(v); localStorage.setItem('player_loop_default', String(v)); }
  const scrollRef  = useRef<HTMLDivElement>(null);
  const rowRefs    = useRef<Map<string, HTMLDivElement>>(new Map());

  // Autocomplete
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [suggOpen,    setSuggOpen]    = useState(false);
  const [suggIdx,     setSuggIdx]     = useState(-1);
  const [acUuid,      setAcUuid]      = useState('');
  const suggTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function fetchSuggestions(term: string) {
    if (suggTimer.current) clearTimeout(suggTimer.current);
    if (!term.trim()) { setSuggestions([]); setAcUuid(''); return; }
    suggTimer.current = setTimeout(async () => {
      try {
        const res = await fetch('/api/splice', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...(token ? { 'x-splice-token': token } : {}) },
          body: JSON.stringify({
            operationName: 'SoundsSearchAutocomplete',
            variables: { term },
            query: 'query SoundsSearchAutocomplete($term: String!) {\n  soundsSearchSuggestions(searchTerm: $term, limit: 7, context: "marketplace") {\n    autocompleteUuid\n    results {\n      autocompleteTerm\n      __typename\n    }\n    __typename\n  }\n}',
          }),
        });
        const data = await res.json();
        const sugg = data?.data?.soundsSearchSuggestions;
        setSuggestions((sugg?.results ?? []).map((r: { autocompleteTerm: string }) => r.autocompleteTerm));
        if (sugg?.autocompleteUuid) setAcUuid(sugg.autocompleteUuid);
      } catch {}
    }, 200);
  }

  // Splice state
  const [spliceItems,   setSpliceItems]   = useState<SampleAsset[]>([]);
  const [spliceTotal,   setSpliceTotal]   = useState(0);
  const [spliceTags,    setSpliceTags]    = useState<TagSummary[]>([]);
  const [spliceLoading, setSpliceLoading] = useState(false);
  const [spliceErr,     setSpliceErr]     = useState('');
  const [splicePage,    setSplicePage]    = useState(1);
  const [spliceMore,    setSpliceMore]    = useState(false);
  const [activeTags,    setActiveTags]    = useState<string[]>([]);
  const [expandTags,    setExpandTags]    = useState(false);
  const [chordType,     setChordType]     = useState('');
  const [category,      setCategory]      = useState<'loop' | 'oneshot' | ''>('');
  const [sort,          setSort]          = useState<SortType>('popularity');
  const [seed,          setSeed]          = useState(randomSeed);

  // Local state
  const [localItems,   setLocalItems]   = useState<LocalSample[]>([]);
  const [localTotal,   setLocalTotal]   = useState(0);
  const [localLoading, setLocalLoading] = useState(false);
  const [localErr,     setLocalErr]     = useState('');
  const [localPage,    setLocalPage]    = useState(0);
  const [localMore,    setLocalMore]    = useState(false);
  const [localSort,    setLocalSort]    = useState<LocalSortType>('id_asc');
  const [instrument,   setInstrument]   = useState('');
  const [genre,        setGenre]        = useState('');
  const [localSrc,     setLocalSrc]     = useState<'all' | 'samples' | 'presets'>('all');
  const [energyMin,    setEnergyMin]    = useState(0); // 0–100

  // ── Fetch ──────────────────────────────────────────────────────────────────
  const fetchSplice = useCallback(async (pg: number, append = false) => {
    setSpliceLoading(true); setSpliceErr('');
    try {
      const vars = {
        page: pg, limit: 50, sort, order: 'DESC',
        random_seed: sort === 'random' ? seed : undefined,
        tags: activeTags.length ? activeTags : [],
        query: dQ || undefined, key: key || undefined,
        chord_type: chordType || undefined,
        min_bpm: bpmMin ? Number(bpmMin) : undefined,
        max_bpm: bpmMax ? Number(bpmMax) : undefined,
        asset_category_slug: category || undefined,
        ac_uuid: acUuid || undefined,
      };
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['x-splice-token'] = token;
      const r = await fetch('/api/splice', { method: 'POST', headers, body: JSON.stringify({ operationName: 'SamplesSearch', variables: vars, query: GQL_QUERY }) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const json = await r.json();
      if (json.errors) throw new Error(json.errors[0]?.message ?? 'GraphQL error');
      const result = json.data?.assetsSearch;
      if (!result) throw new Error('sem dados');
      setSpliceItems(prev => append ? [...prev, ...(result.items ?? [])] : (result.items ?? []));
      setSpliceTotal(result.response_metadata?.records ?? 0);
      setSpliceTags(result.tag_summary ?? []);
      setSplicePage(pg);
      setSpliceMore(pg < (result.pagination_metadata?.totalPages ?? 1));
    } catch (e) { setSpliceErr(String(e)); }
    finally { setSpliceLoading(false); }
  }, [dQ, sort, seed, activeTags, key, chordType, bpmMin, bpmMax, category, acUuid, token]);

  const fetchLocal = useCallback(async (pg: number, append = false) => {
    setLocalLoading(true); setLocalErr('');
    try {
      const p = new URLSearchParams({ limit: '100', page: String(pg), sort: localSort });
      if (dQ)             p.set('q', dQ);
      if (key)            p.set('key', key);
      if (bpmMin)         p.set('bpm_min', bpmMin);
      if (bpmMax)         p.set('bpm_max', bpmMax);
      if (instrument)     p.set('instrument', instrument);
      if (genre)          p.set('style_folder', genre);
      if (localSrc !== 'all') p.set('source', localSrc);
      if (energyMin > 0)  p.set('energy_min', String(energyMin / 100));
      const r = await fetch(`/api/samples-db?${p}`);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const json = await r.json();
      if (json.error) throw new Error(json.error);
      setLocalItems(prev => append ? [...prev, ...(json.items ?? [])] : (json.items ?? []));
      setLocalTotal(json.total ?? 0);
      setLocalPage(pg);
      setLocalMore((pg + 1) * 100 < json.total);
    } catch (e) { setLocalErr(String(e)); }
    finally { setLocalLoading(false); }
  }, [dQ, key, bpmMin, bpmMax, instrument, genre, localSort, localSrc, energyMin]);

  useEffect(() => {
    if (dataSource !== 'splice') return;
    setPlayingId(null); scrollRef.current?.scrollTo(0, 0);
    fetchSplice(1, false);
  }, [dataSource, fetchSplice]);

  useEffect(() => {
    if (dataSource !== 'local') return;
    setPlayingId(null); scrollRef.current?.scrollTo(0, 0);
    fetchLocal(0, false);
  }, [dataSource, fetchLocal]);

  // Infinite scroll
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const handler = () => {
      if (el.scrollTop + el.clientHeight < el.scrollHeight - 200) return;
      if (dataSource === 'splice' && !spliceLoading && spliceMore) fetchSplice(splicePage + 1, true);
      if (dataSource === 'local'  && !localLoading  && localMore)  fetchLocal(localPage + 1, true);
    };
    el.addEventListener('scroll', handler, { passive: true });
    return () => el.removeEventListener('scroll', handler);
  }, [dataSource, spliceLoading, spliceMore, splicePage, localLoading, localMore, localPage, fetchSplice, fetchLocal]);

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement || e.target instanceof HTMLTextAreaElement) return;
      const items: (SampleAsset | LocalSample)[] = dataSource === 'splice' ? spliceItems : localItems;
      const idx = playingId ? items.findIndex(it => getId(it) === playingId) : -1;
      if (e.code === 'Space') {
        e.preventDefault();
        if (playingId) { setPlayingId(null); return; }
        if (items.length > 0 && getAudioUrl(items[0])) setPlayingId(getId(items[0]));
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        const next = items[idx + 1];
        if (next && getAudioUrl(next)) { const id = getId(next); setPlayingId(id); rowRefs.current.get(id)?.scrollIntoView({ block: 'nearest' }); }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        const prev = idx > 0 ? items[idx - 1] : null;
        if (prev && getAudioUrl(prev)) { const id = getId(prev); setPlayingId(id); rowRefs.current.get(id)?.scrollIntoView({ block: 'nearest' }); }
      } else if (e.key === 'Escape') { setPlayingId(null); }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [dataSource, spliceItems, localItems, playingId]);

  // Derived
  const loading     = dataSource === 'splice' ? spliceLoading : localLoading;
  const total       = dataSource === 'splice' ? spliceTotal   : localTotal;
  const err         = dataSource === 'splice' ? spliceErr     : localErr;
  const spliceCount = [dQ, key, chordType, bpmMin, bpmMax, category, sort !== 'popularity'].filter(Boolean).length + activeTags.length;
  const localCount  = [dQ, key, bpmMin, bpmMax, instrument, genre, localSrc !== 'all', energyMin > 0].filter(Boolean).length;
  const filterCount = dataSource === 'splice' ? spliceCount : localCount;

  function clearFilters() {
    setQ(''); setKey(''); setBpmMin(''); setBpmMax('');
    if (dataSource === 'splice') { setChordType(''); setCategory(''); setSort('popularity'); setActiveTags([]); }
    else { setInstrument(''); setGenre(''); setLocalSort('id_asc'); setLocalSrc('all'); setEnergyMin(0); }
  }

  // Genre label helper
  const genreLabel = (key: string) => GENRES.find(g => g.key === key)?.label ?? key;
  const genreCount = (key: string) => {
    const match = dbStats?.topGenres.find(g => g.style_folder.includes(key));
    return match ? fmtN(match.n) : null;
  };

  // Tag taxonomy splits
  const spliceInstrTags  = spliceTags.filter(t => t.tag.taxonomy.name === 'Instrument');
  const spliceGenreTags  = spliceTags.filter(t => t.tag.taxonomy.name === 'Genre');
  const spliceOtherTags  = spliceTags.filter(t => t.tag.taxonomy.name !== 'Instrument' && t.tag.taxonomy.name !== 'Genre');
  const activeInstrCount = spliceInstrTags.filter(t => activeTags.includes(t.tag.uuid)).length;
  const activeGenreCount = spliceGenreTags.filter(t => activeTags.includes(t.tag.uuid)).length;
  const activeOtherCount = spliceOtherTags.filter(t => activeTags.includes(t.tag.uuid)).length;

  // BPM label
  const bpmLabel = bpmExact && bpmMin
    ? `BPM = ${bpmMin}`
    : (bpmMin || bpmMax)
      ? `BPM ${bpmMin || '?'}–${bpmMax || '?'}`
      : 'BPM';

  return (
    <div className="h-screen bg-black text-white flex flex-col overflow-hidden">
      {showSettings && <SettingsDialog token={token} setToken={setToken} source={source} onClose={() => setShowSettings(false)}
        mp3DelayCut={mp3DelayCut} setMp3DelayCut={setMp3DelayCut}
        loopDefault={loopDefault} setLoopDefault={setLoopDefault} />}
      <ToastContainer toasts={toasts} />
      {showDlPanel && (
        <DownloadManagerPanel onClose={() => setShowDlPanel(false)}
          queue={dlManager.queue} history={dlManager.history}
          cancel={dlManager.cancel} retry={dlManager.retry}
          clearDone={dlManager.clearDone} clearHistory={dlManager.clearHistory} />
      )}
      {showFavPanel && (
        <FavoritesPanel onClose={() => setShowFavPanel(false)}
          collections={favs.collections} toggleFav={favs.toggleFav}
          addCollection={favs.addCollection} exportJSON={favs.exportJSON}
          totalCount={favs.totalCount} />
      )}

      {/* ── Header ── */}
      <div className="border-b border-gray-800 px-4 py-2.5 flex items-center gap-3 shrink-0">
        <Link href="/" className="text-gray-500 hover:text-gray-300 transition-colors shrink-0">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div className="w-4 h-4 rounded-sm bg-gradient-to-br from-violet-500 to-cyan-400 shrink-0" />
        <h1 className="text-sm font-semibold text-gray-200 shrink-0">Sample Browser</h1>
        {loading && <RefreshCw className="w-3.5 h-3.5 text-gray-600 animate-spin shrink-0" />}
        <span className="text-xs text-gray-700 shrink-0">{total.toLocaleString()}</span>

        {/* Source toggle */}
        <div className="flex items-center gap-0.5 bg-gray-900 border border-gray-800 rounded-md p-0.5 shrink-0">
          <button onClick={() => setDataSource('splice')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-medium transition-colors ${dataSource === 'splice' ? 'bg-violet-600 text-white' : 'text-gray-500 hover:text-gray-300'}`}>
            <Radio className="w-3 h-3" /> Splice
          </button>
          <button onClick={() => setDataSource('local')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-medium transition-colors ${dataSource === 'local' ? 'bg-emerald-700 text-white' : 'text-gray-500 hover:text-gray-300'}`}>
            <Database className="w-3 h-3" /> Local
          </button>
        </div>

        <div className="ml-auto flex items-center gap-2 shrink-0">
          {/* Sort */}
          {dataSource === 'splice' && (
            <>
              <button onClick={() => { setSeed(randomSeed()); setSort('random'); }} title="Aleatório" className="text-gray-600 hover:text-gray-300 transition-colors">
                <Shuffle className="w-3.5 h-3.5" />
              </button>
              <select value={sort} onChange={e => setSort(e.target.value as SortType)}
                className="text-xs bg-gray-900 border border-gray-700/40 text-gray-400 rounded px-2 py-1 outline-none">
                {SPLICE_SORTS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </>
          )}
          {dataSource === 'local' && (
            <select value={localSort} onChange={e => setLocalSort(e.target.value as LocalSortType)}
              className="text-xs bg-gray-900 border border-gray-700/40 text-gray-400 rounded px-2 py-1 outline-none">
              {LOCAL_SORTS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          )}

          {/* Download panel */}
          <button onClick={toggleDlPanel} title="Downloads"
            className={`relative transition-colors ${showDlPanel || dlManager.activeCount > 0 ? 'text-violet-400' : 'text-gray-600 hover:text-gray-300'}`}>
            <Download className="w-3.5 h-3.5" />
            {dlManager.activeCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 bg-violet-600 text-white text-[7px] rounded-full w-3 h-3 flex items-center justify-center">{dlManager.activeCount}</span>
            )}
          </button>

          {/* Favorites */}
          <button onClick={toggleFavPanel} title="Favoritos"
            className={`relative transition-colors ${showFavPanel ? 'text-amber-400' : favs.totalCount > 0 ? 'text-amber-400/80 hover:text-amber-400' : 'text-gray-600 hover:text-gray-300'}`}>
            <Star className={`w-3.5 h-3.5 ${favs.totalCount > 0 ? 'fill-amber-400/40' : ''}`} />
            {favs.totalCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 bg-amber-600 text-white text-[7px] rounded-full w-3 h-3 flex items-center justify-center">{favs.totalCount > 99 ? '99' : favs.totalCount}</span>
            )}
          </button>

          {/* Settings */}
          <button onClick={() => setShowSettings(true)} title="Configurações"
            className={`transition-colors ${token ? 'text-violet-400 hover:text-violet-300' : 'text-gray-600 hover:text-gray-400'}`}>
            <Settings className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* ── Filter bar ── */}
      <div className="border-b border-gray-800/60 px-3 py-2 flex items-center gap-1.5 shrink-0 flex-wrap">
        {/* Search + Autocomplete */}
        <div className="relative min-w-40 flex-1 max-w-64">
          <div className="flex items-center gap-1.5 bg-gray-900/60 border border-gray-700/40 rounded px-2.5 py-1.5">
            <Search className="w-3 h-3 text-gray-600 shrink-0" />
            <input className="flex-1 bg-transparent text-xs text-gray-300 outline-none placeholder:text-gray-700 min-w-0"
              placeholder={dataSource === 'splice' ? 'buscar no Splice...' : 'arquivo...'}
              value={q}
              onChange={e => {
                setQ(e.target.value); setSuggIdx(-1); setSuggOpen(true); setAcUuid('');
                if (dataSource === 'splice') fetchSuggestions(e.target.value);
              }}
              onFocus={() => { if (suggestions.length > 0) setSuggOpen(true); }}
              onBlur={() => setTimeout(() => setSuggOpen(false), 150)}
              onKeyDown={e => {
                if (!suggOpen || suggestions.length === 0) return;
                if (e.key === 'ArrowDown') { e.preventDefault(); e.stopPropagation(); setSuggIdx(i => Math.min(i + 1, suggestions.length - 1)); }
                else if (e.key === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); setSuggIdx(i => Math.max(i - 1, -1)); }
                else if (e.key === 'Enter' && suggIdx >= 0) { e.preventDefault(); setQ(suggestions[suggIdx]); setSuggOpen(false); }
                else if (e.key === 'Escape') { setSuggOpen(false); setSuggestions([]); }
              }}
            />
            {q && <button onClick={() => { setQ(''); setSuggestions([]); }} className="text-gray-700 hover:text-gray-400 shrink-0"><X className="w-2.5 h-2.5" /></button>}
          </div>
          {/* Suggestions dropdown */}
          {suggOpen && suggestions.length > 0 && dataSource === 'splice' && (
            <div className="absolute top-full left-0 right-0 mt-0.5 z-50 bg-gray-900 border border-gray-700/60 rounded shadow-xl overflow-hidden">
              {suggestions.map((s, i) => (
                <button key={s} onMouseDown={() => { setQ(s); setSuggOpen(false); setSuggestions([]); }}
                  onMouseEnter={() => setSuggIdx(i)}
                  className={`w-full text-left px-3 py-1.5 text-[11px] font-mono flex transition-colors ${i === suggIdx ? 'bg-gray-800 text-gray-100' : 'text-gray-400 hover:bg-gray-800/60'}`}>
                  <span className="text-gray-200">{q.toLowerCase()}</span>
                  <span className="text-gray-500">{s.slice(q.length)}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="w-px h-5 bg-gray-800 mx-0.5 shrink-0" />

        {/* ── Splice filters ── */}
        {dataSource === 'splice' && (<>
          <FilterDropdown
            label={category ? (category === 'loop' ? 'Loop 🔁' : 'One-Shot 🎵') : 'Tipo'}
            active={!!category} onClear={() => setCategory('')}>
            <div className="p-1.5">
              {(['', 'loop', 'oneshot'] as const).map(c => (
                <button key={c || 'all'} onClick={() => setCategory(c)}
                  className={`w-full text-left px-3 py-1.5 text-[11px] rounded hover:bg-gray-800 transition-colors ${category === c ? 'text-violet-300' : 'text-gray-400'}`}>
                  {c === '' ? 'Todos' : c === 'loop' ? 'Loop 🔁' : 'One-Shot 🎵'}
                </button>
              ))}
            </div>
          </FilterDropdown>

          <FilterDropdown label={bpmLabel} active={!!(bpmMin || bpmMax)} onClear={() => { setBpmMin(''); setBpmMax(''); }}>
            <div className="p-3 space-y-2.5">
              {/* Exact / Range toggle */}
              <div className="flex items-center gap-1 text-[10px]">
                <button onClick={() => { setBpmExact(false); setBpmMax(bpmMin); }}
                  className={`px-2.5 py-0.5 rounded-l border transition-colors ${!bpmExact ? 'text-lime-400 border-lime-700 bg-lime-950/30' : 'text-gray-600 border-gray-700 hover:text-gray-400'}`}>
                  Range
                </button>
                <button onClick={() => { setBpmExact(true); setBpmMax(bpmMin); }}
                  className={`px-2.5 py-0.5 rounded-r border-t border-b border-r transition-colors ${bpmExact ? 'text-lime-400 border-lime-700 bg-lime-950/30' : 'text-gray-600 border-gray-700 hover:text-gray-400'}`}>
                  Exato
                </button>
              </div>
              {bpmExact ? (
                <>
                  <input type="number" placeholder="BPM exato" value={bpmMin}
                    onChange={e => { setBpmMin(e.target.value); setBpmMax(e.target.value); }}
                    className="w-full text-xs bg-gray-800 border border-gray-700 text-gray-300 rounded px-2 py-1 outline-none text-center" />
                  <div className="relative h-5 flex items-center mx-0.5">
                    <div className="absolute inset-x-0 h-1 bg-gray-800 rounded-full" />
                    <div className="absolute h-1 bg-lime-600 rounded-full pointer-events-none"
                      style={{ left: `${((Number(bpmMin) || BPM_SLIDER_MIN) - BPM_SLIDER_MIN) / (BPM_SLIDER_MAX - BPM_SLIDER_MIN) * 100}%`, right: 0 }} />
                    <input type="range" min={BPM_SLIDER_MIN} max={BPM_SLIDER_MAX} step="1"
                      value={Number(bpmMin) || BPM_SLIDER_MIN}
                      onChange={e => { setBpmMin(e.target.value); setBpmMax(e.target.value); }}
                      className="absolute inset-0 w-full h-full appearance-none bg-transparent cursor-pointer [&::-webkit-slider-runnable-track]:bg-transparent [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-lime-400 [&::-webkit-slider-thumb]:border-0 [&::-webkit-slider-thumb]:shadow" />
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-center gap-2">
                    <input type="number" placeholder="min" value={bpmMin} onChange={e => setBpmMin(e.target.value)}
                      className="w-16 text-xs bg-gray-800 border border-gray-700 text-gray-300 rounded px-2 py-1 outline-none text-center" />
                    <span className="text-gray-600 flex-1 text-center text-[10px]">{bpmMin && bpmMax ? `${bpmMin}–${bpmMax}` : '–'}</span>
                    <input type="number" placeholder="max" value={bpmMax} onChange={e => setBpmMax(e.target.value)}
                      className="w-16 text-xs bg-gray-800 border border-gray-700 text-gray-300 rounded px-2 py-1 outline-none text-center" />
                  </div>
                  {/* Dual range slider */}
                  <div className="relative h-5 flex items-center mx-0.5">
                    <div className="absolute inset-x-0 h-1 bg-gray-800 rounded-full" />
                    <div className="absolute h-1 bg-lime-600 rounded-full pointer-events-none"
                      style={{
                        left:  `${((Number(bpmMin) || BPM_SLIDER_MIN) - BPM_SLIDER_MIN) / (BPM_SLIDER_MAX - BPM_SLIDER_MIN) * 100}%`,
                        right: `${100 - ((Number(bpmMax) || BPM_SLIDER_MAX) - BPM_SLIDER_MIN) / (BPM_SLIDER_MAX - BPM_SLIDER_MIN) * 100}%`,
                      }} />
                    <input type="range" min={BPM_SLIDER_MIN} max={BPM_SLIDER_MAX} step="1"
                      value={Number(bpmMin) || BPM_SLIDER_MIN}
                      onChange={e => { const v = Number(e.target.value); setBpmMin(String(v)); if (Number(bpmMax) < v) setBpmMax(String(v)); }}
                      className="absolute inset-0 w-full h-full appearance-none bg-transparent cursor-pointer [&::-webkit-slider-runnable-track]:bg-transparent [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-lime-400 [&::-webkit-slider-thumb]:border-0 [&::-webkit-slider-thumb]:shadow" />
                    <input type="range" min={BPM_SLIDER_MIN} max={BPM_SLIDER_MAX} step="1"
                      value={Number(bpmMax) || BPM_SLIDER_MAX}
                      onChange={e => { const v = Number(e.target.value); setBpmMax(String(v)); if (Number(bpmMin) > v) setBpmMin(String(v)); }}
                      className="absolute inset-0 w-full h-full appearance-none bg-transparent cursor-pointer [&::-webkit-slider-runnable-track]:bg-transparent [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-lime-400 [&::-webkit-slider-thumb]:border-0 [&::-webkit-slider-thumb]:shadow" />
                  </div>
                </>
              )}
              <div className="flex flex-wrap gap-1">
                {BPM_PRESETS.map(p => {
                  const active = bpmExact
                    ? bpmMin === p.label && bpmMax === p.label
                    : bpmMin === String(p.min) && bpmMax === String(p.max);
                  return (
                    <button key={p.label} onClick={() => {
                      if (active) { setBpmMin(''); setBpmMax(''); return; }
                      if (bpmExact) { setBpmMin(p.label); setBpmMax(p.label); }
                      else { setBpmMin(String(p.min)); setBpmMax(String(p.max)); }
                    }}
                      className={`text-[10px] px-2 py-0.5 rounded border font-mono transition-colors ${active ? 'text-lime-400 border-lime-700 bg-lime-950/30' : 'text-gray-600 border-gray-800 hover:border-gray-600 hover:text-gray-400'}`}>
                      {p.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </FilterDropdown>

          <FilterDropdown label={key ? `Tom: ${key}` : 'Tom'} active={!!key} onClear={() => setKey('')}>
            <div className="p-2">
              <div className="grid grid-cols-6 gap-0.5">
                {NOTES.map(n => (
                  <button key={n} onClick={() => setKey(key === n ? '' : n)}
                    className={`text-[10px] px-1 py-1.5 rounded border font-mono text-center transition-colors ${key === n ? 'text-sky-400 border-sky-700 bg-sky-950/30' : 'text-gray-600 border-gray-800 hover:border-gray-600 hover:text-gray-400'}`}>
                    {n}
                  </button>
                ))}
              </div>
              <div className="flex gap-1 mt-2">
                {(['', 'major', 'minor'] as const).map(m => (
                  <button key={m || 'all'} onClick={() => setChordType(chordType === m && m !== '' ? '' : m)}
                    className={`flex-1 text-[10px] py-1 rounded border transition-colors ${chordType === m && m !== '' ? 'text-amber-400 border-amber-700 bg-amber-950/20' : m === '' && chordType === '' ? 'text-gray-300 border-gray-600' : 'text-gray-600 border-gray-800 hover:border-gray-600'}`}>
                    {m === '' ? 'all' : m === 'major' ? 'Maj' : 'min'}
                  </button>
                ))}
              </div>
            </div>
          </FilterDropdown>

          {/* Instrumento (taxonomy) */}
          {spliceInstrTags.length > 0 && (
            <FilterDropdown
              label={activeInstrCount > 0 ? `Instr (${activeInstrCount})` : 'Instrumento'}
              active={activeInstrCount > 0}
              onClear={() => setActiveTags(prev => prev.filter(id => !spliceInstrTags.some(t => t.tag.uuid === id)))}
            >
              <div className="max-h-64 overflow-y-auto py-1">
                {spliceInstrTags.map(t => {
                  const on = activeTags.includes(t.tag.uuid);
                  return (
                    <button key={t.tag.uuid}
                      onClick={() => setActiveTags(prev => on ? prev.filter(x => x !== t.tag.uuid) : [...prev, t.tag.uuid])}
                      className={`flex items-center justify-between w-full px-3 py-1.5 text-[11px] hover:bg-gray-800 transition-colors ${on ? 'text-violet-300' : 'text-gray-400'}`}>
                      <span className="flex items-center gap-1.5">
                        {on && <span className="w-1.5 h-1.5 rounded-full bg-violet-500 shrink-0" />}
                        {t.tag.label}
                      </span>
                      <span className="text-gray-600 text-[10px] ml-2">{t.count >= 1000 ? `${(t.count/1000).toFixed(0)}k` : t.count}</span>
                    </button>
                  );
                })}
              </div>
            </FilterDropdown>
          )}

          {/* Gênero (taxonomy) */}
          {spliceGenreTags.length > 0 && (
            <FilterDropdown
              label={activeGenreCount > 0 ? `Gênero (${activeGenreCount})` : 'Gênero'}
              active={activeGenreCount > 0}
              onClear={() => setActiveTags(prev => prev.filter(id => !spliceGenreTags.some(t => t.tag.uuid === id)))}
            >
              <div className="max-h-64 overflow-y-auto py-1">
                {spliceGenreTags.map(t => {
                  const on = activeTags.includes(t.tag.uuid);
                  return (
                    <button key={t.tag.uuid}
                      onClick={() => setActiveTags(prev => on ? prev.filter(x => x !== t.tag.uuid) : [...prev, t.tag.uuid])}
                      className={`flex items-center justify-between w-full px-3 py-1.5 text-[11px] hover:bg-gray-800 transition-colors ${on ? 'text-violet-300' : 'text-gray-400'}`}>
                      <span className="flex items-center gap-1.5">
                        {on && <span className="w-1.5 h-1.5 rounded-full bg-violet-500 shrink-0" />}
                        {t.tag.label}
                      </span>
                      <span className="text-gray-600 text-[10px] ml-2">{t.count >= 1000 ? `${(t.count/1000).toFixed(0)}k` : t.count}</span>
                    </button>
                  );
                })}
              </div>
            </FilterDropdown>
          )}

          {/* Tags: outras taxonomias */}
          {spliceOtherTags.length > 0 && (
            <button onClick={() => setExpandTags(v => !v)}
              className={`flex items-center gap-1 text-[11px] px-2.5 py-1.5 rounded border transition-colors ${activeOtherCount > 0 ? 'text-cyan-300 border-cyan-700/60 bg-cyan-950/20' : 'text-gray-400 border-gray-700/50 hover:border-gray-600 bg-gray-900/40'}`}>
              Tags {activeOtherCount > 0 ? `(${activeOtherCount})` : ''}
              <ChevronDown className={`w-2.5 h-2.5 transition-transform ${expandTags ? 'rotate-180' : ''}`} />
            </button>
          )}
        </>)}

        {/* ── Local filters ── */}
        {dataSource === 'local' && (<>
          <FilterDropdown label={localSrc === 'all' ? 'Tipo' : localSrc === 'samples' ? 'Samples' : '⚡ Presets'} active={localSrc !== 'all'} onClear={() => setLocalSrc('all')}>
            <div className="p-1.5">
              {(['all', 'samples', 'presets'] as const).map(s => (
                <button key={s} onClick={() => setLocalSrc(s)}
                  className={`w-full text-left px-3 py-1.5 text-[11px] rounded hover:bg-gray-800 transition-colors ${localSrc === s ? 'text-emerald-300' : 'text-gray-400'}`}>
                  {s === 'all' ? 'Todos' : s === 'samples' ? 'Samples' : '⚡ Presets'}
                </button>
              ))}
            </div>
          </FilterDropdown>

          <FilterDropdown label={instrument ? instrument : 'Instrumento'} active={!!instrument} onClear={() => setInstrument('')}>
            <div className="max-h-64 overflow-y-auto py-1">
              {dbStats ? dbStats.topInst.map(({ instrument: inst, n }) => (
                <button key={inst} onClick={() => setInstrument(instrument === inst ? '' : inst)}
                  className={`flex items-center justify-between w-full px-3 py-1.5 text-[11px] hover:bg-gray-800 transition-colors ${instrument === inst ? 'text-violet-300' : 'text-gray-400'}`}>
                  <span>{inst}</span>
                  <span className="text-gray-600 text-[10px] ml-2">{fmtN(n)}</span>
                </button>
              )) : (
                <div className="px-3 py-3 text-[11px] text-gray-600">carregando...</div>
              )}
            </div>
          </FilterDropdown>

          <FilterDropdown label={genre ? genreLabel(genre) : 'Gênero'} active={!!genre} onClear={() => setGenre('')}>
            <div className="py-1">
              {GENRES.map(g => {
                const cnt = genreCount(g.key);
                return (
                  <button key={g.key} onClick={() => setGenre(genre === g.key ? '' : g.key)}
                    className={`flex items-center justify-between w-full px-3 py-1.5 text-[11px] hover:bg-gray-800 transition-colors ${genre === g.key ? 'text-violet-300' : 'text-gray-400'}`}>
                    <span>{g.label}</span>
                    {cnt && <span className="text-gray-600 text-[10px] ml-2">{cnt}</span>}
                  </button>
                );
              })}
            </div>
          </FilterDropdown>

          <FilterDropdown label={bpmLabel} active={!!(bpmMin || bpmMax)} onClear={() => { setBpmMin(''); setBpmMax(''); }}>
            <div className="p-3 space-y-2.5">
              <div className="flex items-center gap-1 text-[10px]">
                <button onClick={() => { setBpmExact(false); setBpmMax(bpmMin); }}
                  className={`px-2.5 py-0.5 rounded-l border transition-colors ${!bpmExact ? 'text-lime-400 border-lime-700 bg-lime-950/30' : 'text-gray-600 border-gray-700 hover:text-gray-400'}`}>
                  Range
                </button>
                <button onClick={() => { setBpmExact(true); setBpmMax(bpmMin); }}
                  className={`px-2.5 py-0.5 rounded-r border-t border-b border-r transition-colors ${bpmExact ? 'text-lime-400 border-lime-700 bg-lime-950/30' : 'text-gray-600 border-gray-700 hover:text-gray-400'}`}>
                  Exato
                </button>
              </div>
              {bpmExact ? (
                <>
                  <input type="number" placeholder="BPM exato" value={bpmMin}
                    onChange={e => { setBpmMin(e.target.value); setBpmMax(e.target.value); }}
                    className="w-full text-xs bg-gray-800 border border-gray-700 text-gray-300 rounded px-2 py-1 outline-none text-center" />
                  <div className="relative h-5 flex items-center mx-0.5">
                    <div className="absolute inset-x-0 h-1 bg-gray-800 rounded-full" />
                    <div className="absolute h-1 bg-lime-600 rounded-full pointer-events-none"
                      style={{ left: `${((Number(bpmMin) || BPM_SLIDER_MIN) - BPM_SLIDER_MIN) / (BPM_SLIDER_MAX - BPM_SLIDER_MIN) * 100}%`, right: 0 }} />
                    <input type="range" min={BPM_SLIDER_MIN} max={BPM_SLIDER_MAX} step="1"
                      value={Number(bpmMin) || BPM_SLIDER_MIN}
                      onChange={e => { setBpmMin(e.target.value); setBpmMax(e.target.value); }}
                      className="absolute inset-0 w-full h-full appearance-none bg-transparent cursor-pointer [&::-webkit-slider-runnable-track]:bg-transparent [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-lime-400 [&::-webkit-slider-thumb]:border-0 [&::-webkit-slider-thumb]:shadow" />
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-center gap-2">
                    <input type="number" placeholder="min" value={bpmMin} onChange={e => setBpmMin(e.target.value)}
                      className="w-16 text-xs bg-gray-800 border border-gray-700 text-gray-300 rounded px-2 py-1 outline-none text-center" />
                    <span className="text-gray-600 flex-1 text-center text-[10px]">{bpmMin && bpmMax ? `${bpmMin}–${bpmMax}` : '–'}</span>
                    <input type="number" placeholder="max" value={bpmMax} onChange={e => setBpmMax(e.target.value)}
                      className="w-16 text-xs bg-gray-800 border border-gray-700 text-gray-300 rounded px-2 py-1 outline-none text-center" />
                  </div>
                  {/* Dual range slider */}
                  <div className="relative h-5 flex items-center mx-0.5">
                    <div className="absolute inset-x-0 h-1 bg-gray-800 rounded-full" />
                    <div className="absolute h-1 bg-lime-600 rounded-full pointer-events-none"
                      style={{
                        left:  `${((Number(bpmMin) || BPM_SLIDER_MIN) - BPM_SLIDER_MIN) / (BPM_SLIDER_MAX - BPM_SLIDER_MIN) * 100}%`,
                        right: `${100 - ((Number(bpmMax) || BPM_SLIDER_MAX) - BPM_SLIDER_MIN) / (BPM_SLIDER_MAX - BPM_SLIDER_MIN) * 100}%`,
                      }} />
                    <input type="range" min={BPM_SLIDER_MIN} max={BPM_SLIDER_MAX} step="1"
                      value={Number(bpmMin) || BPM_SLIDER_MIN}
                      onChange={e => { const v = Number(e.target.value); setBpmMin(String(v)); if (Number(bpmMax) < v) setBpmMax(String(v)); }}
                      className="absolute inset-0 w-full h-full appearance-none bg-transparent cursor-pointer [&::-webkit-slider-runnable-track]:bg-transparent [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-lime-400 [&::-webkit-slider-thumb]:border-0 [&::-webkit-slider-thumb]:shadow" />
                    <input type="range" min={BPM_SLIDER_MIN} max={BPM_SLIDER_MAX} step="1"
                      value={Number(bpmMax) || BPM_SLIDER_MAX}
                      onChange={e => { const v = Number(e.target.value); setBpmMax(String(v)); if (Number(bpmMin) > v) setBpmMin(String(v)); }}
                      className="absolute inset-0 w-full h-full appearance-none bg-transparent cursor-pointer [&::-webkit-slider-runnable-track]:bg-transparent [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-lime-400 [&::-webkit-slider-thumb]:border-0 [&::-webkit-slider-thumb]:shadow" />
                  </div>
                </>
              )}
              <div className="flex flex-wrap gap-1">
                {BPM_PRESETS.map(p => {
                  const active = bpmExact
                    ? bpmMin === p.label && bpmMax === p.label
                    : bpmMin === String(p.min) && bpmMax === String(p.max);
                  return (
                    <button key={p.label} onClick={() => {
                      if (active) { setBpmMin(''); setBpmMax(''); return; }
                      if (bpmExact) { setBpmMin(p.label); setBpmMax(p.label); }
                      else { setBpmMin(String(p.min)); setBpmMax(String(p.max)); }
                    }}
                      className={`text-[10px] px-2 py-0.5 rounded border font-mono transition-colors ${active ? 'text-lime-400 border-lime-700 bg-lime-950/30' : 'text-gray-600 border-gray-800 hover:border-gray-600 hover:text-gray-400'}`}>
                      {p.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </FilterDropdown>

          <FilterDropdown label={key ? `Tom: ${key}` : 'Tom'} active={!!key} onClear={() => setKey('')}>
            <div className="p-2">
              <div className="grid grid-cols-6 gap-0.5">
                {NOTES.map(n => (
                  <button key={n} onClick={() => setKey(key === n ? '' : n)}
                    className={`text-[10px] px-1 py-1.5 rounded border font-mono text-center transition-colors ${key === n ? 'text-sky-400 border-sky-700 bg-sky-950/30' : 'text-gray-600 border-gray-800 hover:border-gray-600 hover:text-gray-400'}`}>
                    {n}
                  </button>
                ))}
              </div>
            </div>
          </FilterDropdown>

          <FilterDropdown label={energyMin > 0 ? `Energia ≥${energyMin}%` : 'Energia'} active={energyMin > 0} onClear={() => setEnergyMin(0)}>
            <div className="p-4 w-56">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] text-gray-500">Mínimo</span>
                <span className="text-[11px] text-lime-400 font-mono">{energyMin}%</span>
              </div>
              <input type="range" min={0} max={90} step={5} value={energyMin} onChange={e => setEnergyMin(Number(e.target.value))}
                className="w-full accent-lime-500" />
              <div className="flex justify-between text-[9px] text-gray-700 mt-1">
                <span>0</span><span>45</span><span>90%</span>
              </div>
            </div>
          </FilterDropdown>
        </>)}

        {/* Clear */}
        {filterCount > 0 && (
          <button onClick={clearFilters}
            className="flex items-center gap-1 text-[10px] text-amber-400 border border-amber-800/50 rounded px-2 py-1.5 hover:bg-amber-950/30 transition-colors shrink-0">
            <X className="w-2.5 h-2.5" /> {filterCount}
          </button>
        )}
      </div>

      {/* ── Splice tag drawer (outras taxonomias) ── */}
      {dataSource === 'splice' && expandTags && spliceOtherTags.length > 0 && (
        <div className="border-b border-gray-800/50 px-3 py-2 flex flex-wrap gap-1 shrink-0">
          {spliceOtherTags.map(t => {
            const active = activeTags.includes(t.tag.uuid);
            return (
              <button key={t.tag.uuid}
                onClick={() => setActiveTags(prev => active ? prev.filter(x => x !== t.tag.uuid) : [...prev, t.tag.uuid])}
                className={`text-[10px] px-1.5 py-0.5 rounded border whitespace-nowrap transition-colors ${active ? 'text-cyan-300 border-cyan-700 bg-cyan-950/30' : 'text-gray-600 border-gray-800 hover:border-gray-600 hover:text-gray-400'}`}>
                {t.tag.label} <span className="text-gray-700">{t.count >= 1000 ? `${(t.count / 1000).toFixed(0)}k` : t.count}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* ── CLAP semantic search bar (local only) ── */}
      {dataSource === 'local' && (
        <div className="border-b border-cyan-900/40 bg-cyan-950/10 px-3 py-1.5 flex items-center gap-2 shrink-0">
          <Sparkles className="w-3.5 h-3.5 text-cyan-500 shrink-0" />
          <form className="flex-1 flex items-center gap-2" onSubmit={e => { e.preventDefault(); runClapText(clapQ); }}>
            <input
              className="flex-1 bg-transparent text-xs text-gray-300 outline-none placeholder:text-gray-600"
              placeholder='Busca semântica (CLAP): "dark punchy techno kick", "warm bass Am"...'
              value={clapQ} onChange={e => setClapQ(e.target.value)}
            />
            <button type="submit" disabled={!clapQ.trim() || clapLoading}
              className="text-[10px] px-2.5 py-1 bg-cyan-900/40 hover:bg-cyan-800/50 text-cyan-400 border border-cyan-800/50 rounded transition-colors disabled:opacity-40">
              {clapLoading ? <RefreshCw className="w-3 h-3 animate-spin" /> : 'Buscar'}
            </button>
          </form>
          {clapMode && (
            <button onClick={closeClapPanel} className="text-gray-600 hover:text-gray-400 shrink-0">
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {err && (
        <div className="px-4 py-2 bg-red-950/30 border-b border-red-900/30 text-xs text-red-400 shrink-0">
          {err} <button onClick={() => dataSource === 'splice' ? fetchSplice(1) : fetchLocal(0)} className="ml-3 underline">Tentar novamente</button>
        </div>
      )}

      {/* ── CLAP results panel (fixed right, local mode) ── */}
      {dataSource === 'local' && clapMode && (
        <div className="fixed right-0 top-0 bottom-0 w-96 bg-gray-950 border-l border-cyan-900/40 z-30 flex flex-col shadow-2xl">
          <div className="px-3 py-2.5 border-b border-gray-800 flex items-center gap-2 shrink-0">
            {clapMode === 'text' ? <Sparkles className="w-3.5 h-3.5 text-cyan-400" /> : <Radar className="w-3.5 h-3.5 text-cyan-400" />}
            <div className="flex-1 min-w-0">
              <div className="text-[10px] text-gray-600 uppercase tracking-wide">{clapMode === 'text' ? 'Busca semântica' : 'Similares a'}</div>
              <div className="text-xs text-cyan-300 truncate font-mono">{clapRef}</div>
            </div>
            <button onClick={closeClapPanel} className="text-gray-600 hover:text-gray-300 shrink-0"><X className="w-3.5 h-3.5" /></button>
          </div>

          {clapError && <div className="px-3 py-2 text-xs text-red-400 bg-red-950/20">{clapError}</div>}

          {clapLoading && (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <RefreshCw className="w-6 h-6 text-cyan-600 animate-spin mx-auto mb-2" />
                <p className="text-xs text-gray-600">{clapMode === 'text' ? 'Encodando texto + buscando...' : 'Calculando similaridade...'}</p>
              </div>
            </div>
          )}

          <div className="flex-1 overflow-y-auto">
            {clapHits.map((hit, i) => {
              const hitRelPath = String(hit.path ?? '').replace(/^D:\\1-SPLICER\\/, '').replace(/^F:\\/, 'F:/').replace(/\\/g, '/');
              const audioSrc   = `/api/samples-audio?path=${encodeURIComponent(hitRelPath)}`;
              const dragUrl    = `http://localhost:3000/api/samples-audio?path=${encodeURIComponent(hitRelPath)}`;
              const hitId      = String(hit.id);
              const isPlaying  = playingId === hitId;
              const isFav      = favs.isFav('local', hitId);
              return (
                <div key={hit.id}
                  draggable
                  onDragStart={e => {
                    e.dataTransfer.setData('DownloadURL', `application/octet-stream:${hit.filename}:${dragUrl}`);
                    e.dataTransfer.effectAllowed = 'copy';
                  }}
                  className="px-3 py-2 border-b border-gray-900/60 hover:bg-gray-900/40 transition-colors cursor-grab group/clap"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-[9px] text-gray-700 font-mono w-4 text-right shrink-0">{i+1}</span>
                    <button onClick={() => setPlayingId(isPlaying ? null : hitId)}
                      className="w-5 h-5 rounded-full bg-gray-800 hover:bg-violet-700 flex items-center justify-center shrink-0 transition-colors">
                      {isPlaying ? <Pause className="w-2 h-2 text-white" /> : <Play className="w-2 h-2 text-gray-400 ml-0.5" />}
                    </button>
                    <div className="flex-1 min-w-0">
                      <span className="font-mono text-[10px] text-gray-300 truncate block">{hit.filename}</span>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        {hit.instrument && <span className={`text-[9px] ${instrColorClass(hit.instrument).split(' ')[0]}`}>{hit.instrument}</span>}
                        {hit.bpm && <span className="text-[9px] text-lime-600 font-mono">{Math.round(hit.bpm)}</span>}
                        {hit.key_display && <span className="text-[9px] text-sky-600 font-mono">{hit.key_display}</span>}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 opacity-0 group-hover/clap:opacity-100 transition-opacity shrink-0">
                      <button onClick={() => { navigator.clipboard.writeText(hit.path); }} title="Copiar caminho" className="text-gray-700 hover:text-gray-300">
                        <Copy className="w-3 h-3" />
                      </button>
                      <button onClick={() => favs.toggleFav({ source: 'local', id: hitId, name: hit.filename, bpm: hit.bpm, key: hit.key, keyScale: hit.key_scale, instrument: hit.instrument, audioUrl: hitRelPath })}
                        className={`transition-colors ${isFav ? 'text-amber-400' : 'text-gray-700 hover:text-gray-400'}`}>
                        <Star className="w-3 h-3" fill={isFav ? 'currentColor' : 'none'} />
                      </button>
                      <button onClick={() => runClapSimilar(hit.id, hit.filename)} className="text-gray-700 hover:text-cyan-400 transition-colors">
                        <Radar className="w-3 h-3" />
                      </button>
                    </div>
                    <div className="shrink-0 text-right ml-1">
                      <div className="text-[9px] text-cyan-600 font-mono">{Math.round(hit.similarity * 100)}%</div>
                      <div className="w-8 h-0.5 bg-gray-800 rounded-full overflow-hidden mt-0.5">
                        <div className="h-full bg-cyan-600 rounded-full" style={{ width: `${Math.max(0, (hit.similarity - 0.3) / 0.7) * 100}%` }} />
                      </div>
                    </div>
                  </div>
                  {isPlaying && (
                    <div className="mt-1.5 ml-6">
                      <WaveformPlayer seed={hitId} src={audioSrc} isPlaying={true} onPlay={() => {}} onStop={() => setPlayingId(null)} accent="emerald" />
                    </div>
                  )}
                </div>
              );
            })}
            {!clapLoading && clapHits.length === 0 && !clapError && clapMode && (
              <div className="flex flex-col items-center justify-center py-12 text-gray-700 gap-2">
                <Sparkles className="w-6 h-6 opacity-30" />
                <p className="text-xs">Nenhum resultado</p>
              </div>
            )}
          </div>

          {clapHits.length > 0 && (
            <div className="px-3 py-1.5 border-t border-gray-800 text-[10px] text-gray-600 shrink-0">
              {clapHits.length} resultados · CLAP 512-dim cosine
            </div>
          )}
        </div>
      )}

      {/* ── Column headers ── */}
      <div className="border-b border-gray-800 px-3 py-1 flex items-center gap-2 shrink-0 bg-gray-950 text-[10px] uppercase tracking-wide text-gray-600">
        <div className="w-9 shrink-0" />
        <div className="w-7 shrink-0" />
        <div className="flex-1">Arquivo</div>
        <div className="w-28 shrink-0 hidden md:block" />
        {dataSource === 'local'  && <div className="w-20 shrink-0 hidden md:block">Instr</div>}
        {dataSource === 'splice' && <div className="w-28 shrink-0 hidden md:block">Tags</div>}
        <div className="w-12 shrink-0 text-right">BPM</div>
        <div className="w-12 shrink-0 text-right">Tom</div>
        {dataSource === 'local'  && <div className="w-14 shrink-0 text-right hidden md:block">Energy</div>}
        <div className="w-14 shrink-0 text-right">Dur</div>
        {dataSource === 'local'  && <div className="w-14 shrink-0 text-right hidden lg:block">Acorde</div>}
        <div className="w-6 shrink-0" />
        {dataSource === 'splice' && <div className="w-6 shrink-0" />}
        <div className="hidden lg:flex items-center gap-1 ml-1 text-[9px] text-gray-800">
          <kbd className="bg-gray-900 border border-gray-800 rounded px-1">↑↓</kbd>
          <kbd className="bg-gray-900 border border-gray-800 rounded px-1">Spc</kbd>
          <kbd className="bg-gray-900 border border-gray-800 rounded px-1">Esc</kbd>
        </div>
      </div>

      {/* ── List ── */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto" style={{ paddingBottom: playingId ? 64 : 0 }}>
        {!loading && !err && (dataSource === 'splice' ? spliceItems : localItems).length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 text-gray-700 gap-2">
            <Music className="w-8 h-8 opacity-30" />
            <p className="text-sm">Nenhum resultado</p>
          </div>
        )}

        {/* ── Splice rows ── */}
        {dataSource === 'splice' && spliceItems.map(sample => {
          const pack      = sample.parents?.items?.[0];
          const audioUrl  = sample.files?.[0]?.url ?? '';
          const isPlaying = playingId === sample.uuid;
          const name      = sample.name.split('/').pop() ?? sample.name;
          const isFav     = favs.isFav('splice', sample.uuid);
          const packImg   = pack?.files?.find(f => f.asset_file_type_slug === 'artwork_500')?.url;
          const audioSrc  = audioUrl ? `/api/splice-audio?url=${encodeURIComponent(audioUrl)}` : '';

          return (
            <div key={sample.uuid}
              ref={el => { if (el) rowRefs.current.set(sample.uuid, el); else rowRefs.current.delete(sample.uuid); }}
              className={`border-b border-gray-900/50 transition-colors ${isPlaying ? 'bg-violet-950/20' : 'hover:bg-gray-900/25'}`}>
              <div className="flex items-center gap-2 px-3 py-2">
                <PackThumb pack={pack} />
                <button onClick={() => setPlayingId(isPlaying ? null : sample.uuid)}
                  className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors ${isPlaying ? 'bg-violet-600' : 'bg-gray-800 hover:bg-gray-700'}`}>
                  {isPlaying ? <Pause className="w-3 h-3 text-white" /> : <Play className="w-3 h-3 text-gray-400 ml-0.5" />}
                </button>
                <div className="flex-1 min-w-0">
                  <div className="font-mono text-[11px] text-gray-200 truncate">{name}</div>
                  {pack && <div className="text-[9px] text-gray-600 truncate mt-0.5">{pack.name}</div>}
                </div>
                {/* Waveform (decorativo; áudio gerido pelo bottom player) */}
                <div className="w-28 shrink-0 hidden md:flex items-center px-1">
                  {audioSrc
                    ? <WaveformPlayer seed={sample.uuid} src={audioSrc} isPlaying={false}
                        onPlay={() => setPlayingId(sample.uuid)} onStop={() => {}} accent="violet" />
                    : <div className="flex-1 h-1 bg-gray-800 rounded" />}
                </div>
                {/* Tags */}
                <div className="w-28 hidden md:flex gap-0.5 flex-wrap overflow-hidden" style={{ maxHeight: 32 }}>
                  {sample.tags.slice(0, 3).map(t => {
                    const summary = spliceTags.find(s => s.tag.uuid === t.uuid);
                    return (
                      <button key={t.uuid}
                        title={summary ? `${t.label} · ${summary.count.toLocaleString()} samples` : t.label}
                        onClick={() => setActiveTags(prev => prev.includes(t.uuid) ? prev.filter(x => x !== t.uuid) : [...prev, t.uuid])}
                        className={`text-[9px] px-1 py-0.5 rounded border transition-colors ${activeTags.includes(t.uuid) ? 'text-cyan-300 border-cyan-800' : 'text-gray-700 border-gray-800 hover:border-gray-600 hover:text-gray-500'}`}>
                        {t.label}
                      </button>
                    );
                  })}
                </div>
                <div className="w-12 text-[11px] text-lime-500 font-mono text-right shrink-0">{sample.bpm ?? '—'}</div>
                <div className="w-12 text-[11px] text-sky-500 font-mono text-right shrink-0">{fmtKey(sample.key, sample.chord_type)}</div>
                <div className="w-14 text-[11px] text-gray-500 font-mono text-right shrink-0">{fmtDur(sample.duration)}</div>
                {/* Star */}
                <button onClick={() => favs.toggleFav({ source: 'splice', id: sample.uuid, name, bpm: sample.bpm, key: sample.key, chordType: sample.chord_type, audioUrl, packName: pack?.name, packImg })}
                  className="w-6 h-6 rounded flex items-center justify-center shrink-0 hover:bg-gray-800/60 transition-colors">
                  <Star className={`w-3 h-3 ${isFav ? 'text-amber-400 fill-amber-400' : 'text-gray-700 hover:text-amber-500'}`} />
                </button>
                {/* Download */}
                {audioUrl
                  ? <DownloadButton filename={name} scrambledUrl={audioUrl} dlManager={dlManager} onToast={addToast} />
                  : <div className="w-6 shrink-0" />}
              </div>
            </div>
          );
        })}

        {/* ── Local rows ── */}
        {dataSource === 'local' && localItems.map(sample => {
          const id        = String(sample.id);
          const isPlaying = playingId === id;
          const name      = sample.filename.replace(/\.(wav|mp3|aiff?|flac|ogg)$/i, '');
          const audioSrc  = `/api/samples-audio?path=${encodeURIComponent(sample.relPath)}`;
          const dragUrl   = `http://localhost:3000/api/samples-audio?path=${encodeURIComponent(sample.relPath)}`;
          const isFav     = favs.isFav('local', id);
          const instrCls  = instrColorClass(sample.instrument);

          return (
            <div key={sample.id}
              ref={el => { if (el) rowRefs.current.set(id, el); else rowRefs.current.delete(id); }}
              draggable
              onDragStart={e => {
                e.dataTransfer.setData('DownloadURL', `application/octet-stream:${sample.filename}:${dragUrl}`);
                e.dataTransfer.effectAllowed = 'copy';
                document.body.style.cursor = 'grabbing';
              }}
              onDragEnd={() => { document.body.style.cursor = ''; }}
              className={`border-b border-gray-900/50 transition-colors cursor-grab ${isPlaying ? 'bg-emerald-950/10' : 'hover:bg-gray-900/25'}`}>
              <div className="flex items-center gap-2 px-3 py-2">
                {/* Instrument color block */}
                <div className={`w-9 h-9 rounded shrink-0 flex items-center justify-center border text-[9px] font-bold tracking-tight ${instrCls}`}>
                  {sample.instrument ? sample.instrument.slice(0, 3).toUpperCase() : '···'}
                </div>
                {/* Play */}
                <button onClick={() => setPlayingId(isPlaying ? null : id)}
                  className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors ${isPlaying ? 'bg-emerald-700' : 'bg-gray-800 hover:bg-gray-700'}`}>
                  {isPlaying ? <Pause className="w-3 h-3 text-white" /> : <Play className="w-3 h-3 text-gray-400 ml-0.5" />}
                </button>
                {/* Name */}
                <div className="flex-1 min-w-0">
                  <div className="font-mono text-[11px] text-gray-200 truncate">{name}</div>
                  <div className="text-[9px] text-gray-700 truncate mt-0.5 font-mono">{sample.relPath.split('/').slice(0,-1).join(' › ')}</div>
                </div>
                {/* Waveform (decorativo; áudio gerido pelo bottom player) */}
                <div className="w-28 shrink-0 hidden md:flex items-center px-1">
                  <WaveformPlayer seed={id} src={audioSrc} isPlaying={false}
                    onPlay={() => setPlayingId(id)} onStop={() => {}} accent="emerald" />
                </div>
                {/* Instrument pill */}
                <div className="w-20 hidden md:flex items-center justify-end shrink-0">
                  {sample.instrument && (
                    <span className={`text-[10px] px-1.5 py-0.5 rounded border font-medium truncate max-w-full ${instrCls}`}>
                      {sample.instrument}
                    </span>
                  )}
                </div>
                <div className="w-12 text-[11px] text-lime-500 font-mono text-right shrink-0">{sample.bpm != null ? Math.round(sample.bpm) : '—'}</div>
                <div className="w-12 text-[11px] text-sky-500 font-mono text-right shrink-0">{fmtKey(sample.key, sample.key_scale)}</div>
                {/* Energy */}
                <div className="w-14 hidden md:flex items-center justify-end gap-1 shrink-0">
                  {sample.energy != null ? (
                    <>
                      <div className="w-7 h-1.5 bg-gray-800 rounded-full overflow-hidden">
                        <div className="h-full bg-lime-600 rounded-full" style={{ width: `${Math.min(100, sample.energy * 100)}%` }} />
                      </div>
                      <span className="text-[9px] text-gray-600 font-mono w-5 text-right">{Math.round(sample.energy * 100)}</span>
                    </>
                  ) : <span className="text-gray-700 text-[10px]">—</span>}
                </div>
                <div className="w-14 text-[11px] text-gray-500 font-mono text-right shrink-0">
                  {sample.duration != null ? fmtDur(sample.duration * 1000) : '—'}
                </div>
                {/* Chord */}
                <div className="w-14 hidden lg:block text-[11px] text-indigo-400 font-mono text-right shrink-0">
                  {sample.chord ?? '—'}
                </div>
                {/* Radar (CLAP similar) */}
                <button onClick={() => runClapSimilar(sample.id, sample.filename)} title="Encontrar similares (CLAP)"
                  className={`w-6 h-6 rounded flex items-center justify-center shrink-0 transition-colors ${clapMode === 'similar' && clapRef === sample.filename ? 'text-cyan-400' : 'text-gray-700 hover:text-cyan-400'}`}>
                  <Radar className="w-3 h-3" />
                </button>
                {/* Star */}
                <button onClick={() => favs.toggleFav({ source: 'local', id, name: sample.filename, bpm: sample.bpm, key: sample.key, keyScale: sample.key_scale, instrument: sample.instrument, audioUrl: sample.relPath })}
                  className="w-6 h-6 rounded flex items-center justify-center shrink-0 hover:bg-gray-800/60 transition-colors">
                  <Star className={`w-3 h-3 ${isFav ? 'text-amber-400 fill-amber-400' : 'text-gray-700 hover:text-amber-500'}`} />
                </button>
              </div>
            </div>
          );
        })}

        {loading && <div className="flex justify-center py-6"><RefreshCw className="w-5 h-5 text-gray-600 animate-spin" /></div>}

        {!loading && dataSource === 'splice' && !spliceMore && spliceItems.length > 0 && (
          <div className="text-center py-4 text-[10px] text-gray-700">{spliceTotal.toLocaleString()} samples · fim</div>
        )}
        {!loading && dataSource === 'local' && !localMore && localItems.length > 0 && (
          <div className="text-center py-4 text-[10px] text-gray-700">{localTotal.toLocaleString()} locais · fim</div>
        )}
      </div>

      {/* ── Persistent Bottom Player ── */}
      {playingId && (() => {
        const items    = dataSource === 'splice' ? spliceItems : localItems;
        const idx      = items.findIndex(it => getId(it) === playingId);
        const item     = idx >= 0 ? items[idx] : null;
        if (!item) return null;

        const isSplice  = dataSource === 'splice';
        const sItem     = item as SampleAsset;
        const lItem     = item as LocalSample;
        const name      = isSplice ? (sItem.name.split('/').pop() ?? sItem.name) : lItem.filename.replace(/\.(wav|mp3|aiff?|flac|ogg)$/i, '');
        const audioUrl  = isSplice ? (sItem.files?.[0]?.url ?? '') : '';
        const audioSrc  = isSplice
          ? (audioUrl ? `/api/splice-audio?url=${encodeURIComponent(audioUrl)}` : '')
          : `/api/samples-audio?path=${encodeURIComponent(lItem.relPath)}`;
        const pack         = isSplice ? (sItem.parents?.items?.[0] ?? undefined) : undefined;
        const waveformUrl  = isSplice ? (sItem.files?.[1]?.url ?? '') : '';
        const instrCls  = !isSplice ? instrColorClass(lItem.instrument) : '';
        const prevItem  = idx > 0 ? items[idx - 1] : null;
        const nextItem  = idx < items.length - 1 ? items[idx + 1] : null;

        const playNext  = () => {
          if (nextItem && getAudioUrl(nextItem)) { setPlayingId(getId(nextItem)); }
          else { setPlayingId(null); }
        };

        return (
          <div className="fixed bottom-0 left-0 right-0 z-40 bg-gray-950/95 backdrop-blur border-t border-gray-800 px-3 py-2 flex items-center gap-2.5">
            {/* Thumb */}
            {isSplice
              ? <PackThumb pack={pack} />
              : <div className={`w-8 h-8 rounded shrink-0 flex items-center justify-center border text-[9px] font-bold ${instrCls}`}>
                  {lItem.instrument ? lItem.instrument.slice(0, 3).toUpperCase() : '···'}
                </div>
            }
            {/* Info */}
            <div className="min-w-0 w-44 shrink-0">
              <div className="font-mono text-[11px] text-gray-200 truncate">{name}</div>
              {pack && <div className="text-[9px] text-gray-600 truncate">{pack.name}</div>}
              {!isSplice && lItem.instrument && <div className="text-[9px] text-gray-600 truncate">{lItem.instrument}</div>}
            </div>
            {/* Skip Prev */}
            <button onClick={() => prevItem && getAudioUrl(prevItem) && setPlayingId(getId(prevItem))}
              disabled={!prevItem}
              className="w-6 h-6 rounded flex items-center justify-center text-gray-500 hover:text-gray-200 disabled:opacity-25 transition-colors shrink-0">
              <SkipBack className="w-3.5 h-3.5" />
            </button>
            {/* Play/Pause */}
            <button onClick={() => setPlayingId(null)}
              className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-colors ${isSplice ? 'bg-violet-600 hover:bg-violet-500' : 'bg-emerald-700 hover:bg-emerald-600'}`}>
              <Pause className="w-3.5 h-3.5 text-white" />
            </button>
            {/* Skip Next */}
            <button onClick={playNext}
              disabled={!nextItem || loopEnabled}
              className="w-6 h-6 rounded flex items-center justify-center text-gray-500 hover:text-gray-200 disabled:opacity-25 transition-colors shrink-0">
              <SkipForward className="w-3.5 h-3.5" />
            </button>
            {/* Loop */}
            <button onClick={() => setLoopEnabled(v => !v)} title="Loop"
              className={`w-6 h-6 rounded flex items-center justify-center shrink-0 transition-colors ${loopEnabled ? 'text-lime-400 bg-lime-950/30' : 'text-gray-700 hover:text-gray-400'}`}>
              <Repeat className="w-3 h-3" />
            </button>
            {/* Waveform */}
            <div className="flex-1 min-w-0 px-1">
              {audioSrc && (
                <WaveformPlayer
                  seed={playingId} src={audioSrc} isPlaying={true}
                  volume={playerVolume} loop={loopEnabled}
                  waveformUrl={waveformUrl || undefined}
                  startOffset={isSplice && mp3DelayCut ? 0.026 : 0}
                  onPlay={() => {}} onStop={loopEnabled ? () => {} : playNext}
                  accent={isSplice ? 'violet' : 'emerald'}
                />
              )}
            </div>
            {/* BPM + Key */}
            <div className="shrink-0 text-[11px] font-mono text-lime-500 w-10 text-right">
              {isSplice ? (sItem.bpm ?? '') : (lItem.bpm != null ? Math.round(lItem.bpm) : '')}
            </div>
            <div className="shrink-0 text-[11px] font-mono text-sky-500 w-12 text-right">
              {isSplice ? fmtKey(sItem.key, sItem.chord_type) : fmtKey(lItem.key, lItem.key_scale)}
            </div>
            {/* Volume */}
            <div className="shrink-0 flex items-center gap-1">
              <Volume2 className="w-3 h-3 text-gray-600" />
              <input type="range" min="0" max="1" step="0.05" value={playerVolume}
                onChange={e => setPlayerVolume(Number(e.target.value))}
                className="w-16 h-1 accent-violet-500" />
            </div>
            {/* Close */}
            <button onClick={() => setPlayingId(null)}
              className="w-6 h-6 rounded flex items-center justify-center text-gray-700 hover:text-gray-400 shrink-0 transition-colors">
              <X className="w-3 h-3" />
            </button>
          </div>
        );
      })()}
    </div>
  );
}
