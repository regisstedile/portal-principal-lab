'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import type { BpmAnalyzer } from 'realtime-bpm-analyzer';

// ── Constants ─────────────────────────────────────────────────────────────────

const API = 'http://localhost:7337';
const LIMIT = 80;

const GENRE_META: Record<string, { label: string; color: string }> = {
  '1-MELODIC-TECHNO':    { label: 'Melodic Techno',    color: '#8b5cf6' },
  '2-PROGRESSIVE-HOUSE': { label: 'Progressive House', color: '#3b82f6' },
  '3-DEEP-HOUSE':        { label: 'Deep House',        color: '#0ea5e9' },
  '4-TECHNO':            { label: 'Techno',            color: '#6b7280' },
  '5-BRAZILIAN-BASS':    { label: 'Brazilian Bass',    color: '#f59e0b' },
  '6-AFRO-HOUSE':        { label: 'Afro House',        color: '#10b981' },
};

const INSTR_COLORS: Record<string, string> = {
  Kick: '#71717a', Snare: '#71717a', Hat: '#71717a', Perc: '#71717a',
  Synth: '#a78bfa', Pad: '#818cf8', Bass: '#38bdf8',
  Loop: '#34d399', Vocal: '#f472b6', FX: '#fb923c',
};

type SortKey = 'default' | 'bpm_asc' | 'bpm_desc' | 'dur_asc' | 'dur_desc' | 'key';
type SearchMode = 'filename' | 'ai' | 'similar';

// ── Types ─────────────────────────────────────────────────────────────────────

interface Sample {
  id: number;
  path: string;
  filename: string;
  style_folder: string | null;
  pack: string | null;
  duration: number | null;
  bpm: number | null;
  key: string | null;
  key_scale: string | null;
  instrument: string | null;
  predicted_style: string | null;
  similarity?: number;
}

interface Facets {
  instruments: string[];
  keys: string[];
  style_folders: string[];
  bpm_min: number;
  bpm_max: number;
}

interface Filters {
  q: string;
  instrument: string;
  style_folder: string;
  key: string;
  key_scale: string;
  bpm_min: string;
  bpm_max: string;
  type: string;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function fmtDuration(s: number | null): string {
  if (!s) return '--';
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, '0')}`;
}

function fmtKey(key: string | null, scale: string | null): string {
  if (!key) return '--';
  return scale === 'minor' ? `${key}m` : key;
}

function fmtBpm(bpm: number | null): string {
  if (!bpm) return '--';
  return String(Math.round(bpm));
}

function genreLabel(folder: string | null): string {
  return GENRE_META[folder ?? '']?.label ?? (folder ?? '');
}

function genreColor(folder: string | null): string {
  return GENRE_META[folder ?? '']?.color ?? '#52525b';
}

function instrColor(instr: string | null): string {
  return INSTR_COLORS[instr ?? ''] ?? '#52525b';
}

function peaksFor(id: number): number[] {
  return Array.from({ length: 24 }, (_, i) => {
    const v = Math.abs(Math.sin(id * 0.137 + i * 1.312 + Math.cos(id * 0.07 + i)));
    return Math.max(3, Math.round(v * 22));
  });
}

function sortSamples(samples: Sample[], sort: SortKey): Sample[] {
  if (sort === 'default') return samples;
  return [...samples].sort((a, b) => {
    if (sort === 'bpm_asc')  return (a.bpm ?? 0) - (b.bpm ?? 0);
    if (sort === 'bpm_desc') return (b.bpm ?? 0) - (a.bpm ?? 0);
    if (sort === 'dur_asc')  return (a.duration ?? 0) - (b.duration ?? 0);
    if (sort === 'dur_desc') return (b.duration ?? 0) - (a.duration ?? 0);
    if (sort === 'key')      return (a.key ?? 'zzz').localeCompare(b.key ?? 'zzz');
    return 0;
  });
}

// ── Key detection (Krumhansl-Kessler profiles) ───────────────────────────────

const KK_MAJOR = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
const KK_MINOR = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
const KEY_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

function kkCorrelate(chroma: number[], profile: number[]): number {
  const mc = chroma.reduce((s, v) => s + v, 0) / 12;
  const mp = profile.reduce((s, v) => s + v, 0) / 12;
  let num = 0, dc2 = 0, dp2 = 0;
  for (let i = 0; i < 12; i++) {
    const c = chroma[i] - mc, p = profile[i] - mp;
    num += c * p; dc2 += c * c; dp2 += p * p;
  }
  return dc2 === 0 || dp2 === 0 ? 0 : num / Math.sqrt(dc2 * dp2);
}

function detectKeyFromChroma(chroma: number[]): { key: string; scale: string } {
  let best = -Infinity, bestKey = 'C', bestScale = 'major';
  for (let i = 0; i < 12; i++) {
    const rotated = [...chroma.slice(i), ...chroma.slice(0, i)];
    const maj = kkCorrelate(rotated, KK_MAJOR);
    const min = kkCorrelate(rotated, KK_MINOR);
    if (maj > best) { best = maj; bestKey = KEY_NAMES[i]; bestScale = 'major'; }
    if (min > best) { best = min; bestKey = KEY_NAMES[i]; bestScale = 'minor'; }
  }
  return { key: bestKey, scale: bestScale };
}

function chromaFromAnalyser(analyser: AnalyserNode): number[] | null {
  const freqData = new Uint8Array(analyser.frequencyBinCount);
  analyser.getByteFrequencyData(freqData);
  const energy = freqData.reduce((s, v) => s + v, 0) / freqData.length;
  if (energy < 5) return null; // silence
  const sr = analyser.context.sampleRate;
  const fftSize = analyser.fftSize;
  const chroma = new Array(12).fill(0);
  const binHz = sr / fftSize;
  for (let bin = 1; bin < freqData.length; bin++) {
    const freq = bin * binHz;
    if (freq < 27.5 || freq > 4186) continue; // A0–C8
    const midi = Math.round(69 + 12 * Math.log2(freq / 440));
    const pc = ((midi % 12) + 12) % 12;
    chroma[pc] += freqData[bin] / 255;
  }
  const max = Math.max(...chroma, 0.001);
  return chroma.map(v => v / max);
}

function fileUriFromPath(path: string): string {
  const normalized = path.replace(/\\/g, '/').replace(/^\//, '');
  return `file:///${encodeURI(normalized).replace(/#/g, '%23')}`;
}

function mimeFromFilename(filename: string): string {
  const ext = filename.split('.').pop()?.toLowerCase();
  if (ext === 'mp3') return 'audio/mpeg';
  if (ext === 'flac') return 'audio/flac';
  if (ext === 'ogg') return 'audio/ogg';
  if (ext === 'aif' || ext === 'aiff') return 'audio/aiff';
  return 'audio/wav';
}

// ── Sub-components ────────────────────────────────────────────────────────────

function MiniWave({ id, active }: { id: number; active: boolean }) {
  const peaks = peaksFor(id);
  return (
    <div className="flex items-center gap-px h-7 shrink-0" style={{ width: 64 }}>
      {peaks.map((h, i) => (
        <div
          key={i}
          className="w-px rounded-full transition-colors duration-300"
          style={{
            height: h,
            backgroundColor: active
              ? (i % 2 === 0 ? '#8b5cf6' : '#a78bfa')
              : '#3f3f46',
          }}
        />
      ))}
    </div>
  );
}

function Tag({ label, color }: { label: string; color: string }) {
  return (
    <span
      className="inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-medium leading-none shrink-0"
      style={{ backgroundColor: color + '22', color }}
    >
      {label}
    </span>
  );
}

function FilterSelect({
  label, value, options, onChange,
}: { label: string; value: string; options: string[]; onChange: (v: string) => void }) {
  const active = !!value;
  return (
    <select
      value={value}
      onChange={e => onChange(e.target.value)}
      className={`h-8 rounded-full px-3 text-xs border bg-transparent cursor-pointer appearance-none pr-6 focus:outline-none transition-colors shrink-0
        ${active ? 'border-violet-500 text-violet-300' : 'border-zinc-700 text-zinc-400 hover:border-zinc-500'}`}
    >
      <option value="">{label}</option>
      {options.map(o => <option key={o} value={o}>{o}</option>)}
    </select>
  );
}

function SampleRow({
  sample, isPlaying, isFav, onPlay, onFindSimilar, onToggleFav,
}: {
  sample: Sample;
  isPlaying: boolean;
  isFav: boolean;
  onPlay: (s: Sample) => void;
  onFindSimilar: (s: Sample) => void;
  onToggleFav: (s: Sample) => void;
}) {
  const fileUri = fileUriFromPath(sample.path);
  const mime = mimeFromFilename(sample.filename);

  return (
    <div
      draggable
      onDragStart={e => {
        e.dataTransfer.effectAllowed = 'copy';
        e.dataTransfer.setData('text/uri-list', fileUri);
        e.dataTransfer.setData('text/plain', sample.path);
        e.dataTransfer.setData('DownloadURL', `${mime}:${sample.filename}:${fileUri}`);
      }}
      className={`grid items-center gap-2 px-3 h-[52px] border-b border-zinc-900/80 group transition-colors cursor-grab active:cursor-grabbing
        ${isPlaying ? 'bg-violet-950/40' : 'hover:bg-zinc-900/50'}`}
      style={{ gridTemplateColumns: '8px 36px 1fr 68px 50px 60px 50px 72px' }}
    >
      <div className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: genreColor(sample.style_folder) }} />

      <button
        onClick={() => onPlay(sample)}
        className={`w-7 h-7 rounded-full flex items-center justify-center border transition-all shrink-0
          ${isPlaying
            ? 'border-violet-500 bg-violet-500 text-white'
            : 'border-zinc-700 text-zinc-500 hover:border-zinc-400 hover:text-white group-hover:border-zinc-500'}`}
      >
        {isPlaying
          ? <PauseIcon />
          : <PlayIcon />}
      </button>

      <div className="min-w-0 flex flex-col gap-0.5">
        <div className="text-xs text-zinc-200 truncate leading-none font-medium">{sample.filename}</div>
        <div className="flex gap-1 items-center overflow-hidden">
          {sample.instrument && <Tag label={sample.instrument} color={instrColor(sample.instrument)} />}
          {sample.style_folder && <Tag label={genreLabel(sample.style_folder)} color={genreColor(sample.style_folder)} />}
          {sample.similarity !== undefined && (
            <Tag label={`${Math.round(sample.similarity * 100)}% match`} color="#8b5cf6" />
          )}
          {sample.pack && <span className="text-[10px] text-zinc-600 truncate">{sample.pack}</span>}
        </div>
      </div>

      <MiniWave id={sample.id} active={isPlaying} />

      <div className="text-xs text-zinc-500 text-right tabular-nums">{fmtDuration(sample.duration)}</div>
      <div className="text-xs text-right tabular-nums" style={{ color: sample.key ? '#34d399' : '#3f3f46' }}>
        {fmtKey(sample.key, sample.key_scale)}
      </div>
      <div className="text-xs text-right tabular-nums" style={{ color: sample.bpm ? '#fb923c' : '#3f3f46' }}>
        {fmtBpm(sample.bpm)}
      </div>

      <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={() => onFindSimilar(sample)}
          title="Encontrar similares"
          className="h-6 px-2 rounded text-[10px] text-violet-400 border border-violet-800/60 hover:border-violet-500 hover:text-violet-300 transition-colors"
        >
          ~sim
        </button>
        <button
          onClick={() => onToggleFav(sample)}
          title={isFav ? 'Remover dos favoritos' : 'Salvar nos favoritos'}
          className={`w-6 h-6 rounded flex items-center justify-center transition-colors ${isFav ? 'text-pink-400 opacity-100 !opacity-100' : 'text-zinc-600 hover:text-pink-400'}`}
        >
          <HeartIcon filled={isFav} />
        </button>
        <button
          onClick={() => navigator.clipboard.writeText(sample.path)}
          title="Copiar caminho"
          className="w-6 h-6 rounded flex items-center justify-center text-zinc-600 hover:text-zinc-300 transition-colors"
        >
          <CopyIcon />
        </button>
      </div>
    </div>
  );
}

// ── Real waveform via /api/peaks ─────────────────────────────────────────────

function RealWaveform({ sample, progress, onSeek }: {
  sample: Sample; progress: number; onSeek: (pct: number) => void;
}) {
  const [peakState, setPeakState] = useState<{ sampleId: number; peaks: number[] } | null>(null);
  const prevId = useRef<number>(-1);

  useEffect(() => {
    if (sample.id === prevId.current) return;
    prevId.current = sample.id;
    let cancelled = false;
    fetch(`${API}/api/peaks?path=${encodeURIComponent(sample.path)}&n_peaks=120`)
      .then(r => r.ok ? r.json() : null)
      .then(d => {
        if (!cancelled && d?.peaks?.length) {
          setPeakState({ sampleId: sample.id, peaks: d.peaks });
        }
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [sample.id, sample.path]);

  const peaks = peakState?.sampleId === sample.id ? peakState.peaks : [];
  const bars  = peaks.length > 0 ? peaks : peaksFor(sample.id).map(v => v / 24);
  const maxP  = Math.max(...bars, 0.01);

  return (
    <div
      className="flex items-center gap-px h-10 flex-1 cursor-pointer group/wave"
      onClick={e => {
        const r = e.currentTarget.getBoundingClientRect();
        onSeek((e.clientX - r.left) / r.width);
      }}
    >
      {bars.map((v, i) => {
        const pct    = i / bars.length;
        const played = pct < progress;
        const h      = Math.max(2, Math.round((v / maxP) * 36));
        return (
          <div
            key={i}
            className="flex-1 rounded-sm"
            style={{
              height: h,
              backgroundColor: played ? '#8b5cf6' : '#3f3f46',
              minWidth: 1,
              transition: 'background-color 0.1s',
            }}
          />
        );
      })}
    </div>
  );
}

function PlayerBar({
  sample, isPlaying, progress, detectedBpm, detectedKey, onPlayPause, onSeek, onSaveKey,
}: {
  sample: Sample; isPlaying: boolean; progress: number; detectedBpm: number | null;
  detectedKey: { key: string; scale: string } | null;
  onPlayPause: () => void; onSeek: (pct: number) => void;
  onSaveKey: () => void;
}) {
  const dbBpm    = sample.bpm ? Math.round(sample.bpm) : null;
  const showLive = detectedBpm !== null && detectedBpm !== dbBpm;

  return (
    <div className="fixed bottom-0 left-0 right-0 h-16 border-t border-zinc-800 bg-zinc-950/95 backdrop-blur flex items-center px-4 gap-3 z-50">
      <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: genreColor(sample.style_folder) }} />

      <div className="min-w-0 w-52 shrink-0">
        <div className="text-xs font-medium text-zinc-200 truncate">{sample.filename}</div>
        <div className="flex gap-1 mt-0.5">
          {sample.instrument && <Tag label={sample.instrument} color={instrColor(sample.instrument)} />}
          {sample.style_folder && <Tag label={genreLabel(sample.style_folder)} color={genreColor(sample.style_folder)} />}
        </div>
      </div>

      <button
        onClick={onPlayPause}
        className="w-8 h-8 rounded-full flex items-center justify-center bg-violet-600 hover:bg-violet-500 text-white shrink-0 transition-colors"
      >
        {isPlaying ? <PauseIcon /> : <PlayIcon />}
      </button>

      <RealWaveform sample={sample} progress={progress} onSeek={onSeek} />

      <div className="flex items-center gap-3 text-xs tabular-nums shrink-0">
        <span className="flex items-center gap-1">
          <span
            style={{ color: sample.key ? '#34d399' : detectedKey ? '#22d3ee' : '#3f3f46' }}
            title={!sample.key && detectedKey ? 'Key detectada em tempo real' : undefined}
          >
            {sample.key
              ? fmtKey(sample.key, sample.key_scale)
              : detectedKey
              ? `${fmtKey(detectedKey.key, detectedKey.scale)} ~`
              : '--'}
          </span>
          {!sample.key && detectedKey && (
            <button
              onClick={onSaveKey}
              title="Salvar key detectada no banco de dados"
              className="text-[9px] px-1.5 py-0.5 rounded border border-cyan-700/60 text-cyan-500 hover:border-cyan-500 hover:text-cyan-300 transition-colors leading-none"
            >
              salvar
            </button>
          )}
        </span>
        <div className="flex flex-col items-end leading-none gap-0.5">
          {dbBpm && <span style={{ color: '#fb923c' }}>{dbBpm}</span>}
          {showLive && <span className="text-[10px] text-violet-400">≈{detectedBpm} live</span>}
          {!dbBpm && !detectedBpm && <span className="text-zinc-700">--</span>}
        </div>
        <span className="text-zinc-500">{fmtDuration(sample.duration)}</span>
      </div>

      <div className="text-[10px] text-zinc-700 shrink-0 hidden xl:block">
        ⎵ · ↑↓ · drag→DAW
      </div>
    </div>
  );
}

// ── Tiny Icons ────────────────────────────────────────────────────────────────

function PlayIcon() {
  return <svg width="9" height="10" viewBox="0 0 9 10" fill="currentColor"><path d="M0 0l9 5-9 5V0z" /></svg>;
}
function PauseIcon() {
  return <svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor"><rect x="1" y="0" width="3" height="10" rx="1" /><rect x="6" y="0" width="3" height="10" rx="1" /></svg>;
}
function CopyIcon() {
  return <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" /></svg>;
}
function SparkleIcon() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 17l-6.2 4.3 2.4-7.4L2 9.4h7.6L12 2z" /></svg>;
}
function HeartIcon({ filled }: { filled: boolean }) {
  return filled
    ? <svg width="12" height="12" viewBox="0 0 24 24" fill="#f472b6" stroke="#f472b6" strokeWidth="2"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z" /></svg>
    : <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z" /></svg>;
}

// ── Favorites hook ────────────────────────────────────────────────────────────

const FAV_KEY = 'ls-favorites';

function useFavorites() {
  const [favs, setFavs] = useState<Map<number, Sample>>(() => new Map());

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const raw = localStorage.getItem(FAV_KEY);
        const arr: [number, Sample][] = raw ? JSON.parse(raw) : [];
        setFavs(new Map(arr));
      } catch {
        setFavs(new Map());
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const toggle = useCallback((sample: Sample) => {
    setFavs(prev => {
      const next = new Map(prev);
      if (next.has(sample.id)) next.delete(sample.id);
      else next.set(sample.id, sample);
      try {
        localStorage.setItem(FAV_KEY, JSON.stringify([...next.entries()]));
      } catch {
        // Favorites are best-effort; keep in-memory state when storage is unavailable.
      }
      return next;
    });
  }, []);

  return { favs, toggle };
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function LocalSamplesPage() {
  const { favs, toggle: toggleFav } = useFavorites();
  const [showFavs, setShowFavs] = useState(false);

  const [facets, setFacets] = useState<Facets | null>(null);
  const [filters, setFilters] = useState<Filters>({
    q: '', instrument: '', style_folder: '', key: '', key_scale: '', bpm_min: '', bpm_max: '', type: '',
  });
  const [searchMode, setSearchMode] = useState<SearchMode>('filename');
  const [sort, setSort] = useState<SortKey>('default');
  const [similarRef, setSimilarRef] = useState<Sample | null>(null);

  const [rawSamples, setRawSamples] = useState<Sample[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [aiNote, setAiNote] = useState('');
  const [fillKeysStatus, setFillKeysStatus] = useState<'idle' | 'running' | 'done'>('idle');
  const [fillKeysResult, setFillKeysResult] = useState('');
  const [apiOffline, setApiOffline] = useState(false);

  const [current, setCurrent] = useState<Sample | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);

  const [detectedBpm, setDetectedBpm] = useState<number | null>(null);
  const [detectedKey, setDetectedKey] = useState<{ key: string; scale: string } | null>(null);

  const audioRef    = useRef<HTMLAudioElement>(null);
  const fetchId     = useRef(0);
  const bpmRunRef   = useRef(0);
  const keyRunRef   = useRef(0);
  const keyIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const srcNodeRef  = useRef<MediaElementAudioSourceNode | null>(null);
  const analyzerRef = useRef<BpmAnalyzer | null>(null);
  const keyAnalyserRef = useRef<AnalyserNode | null>(null);

  const displaySamples = showFavs ? [...favs.values()] : rawSamples;
  const samples = sortSamples(displaySamples, sort);

  // ── Fetch facets ─────────────────────────────────────────────────────────────
  useEffect(() => {
    fetch(`${API}/api/facets`, { signal: AbortSignal.timeout(5000) })
      .then(r => r.json()).then(setFacets)
      .catch(() => {});
  }, []);

  // ── Build query params ────────────────────────────────────────────────────────
  const buildParams = useCallback((off: number) => {
    const p = new URLSearchParams();
    if (filters.q)            p.set('q', filters.q);
    if (filters.instrument)   p.set('instrument', filters.instrument);
    if (filters.style_folder) p.set('style_folder', filters.style_folder);
    if (filters.key)          p.set('key', filters.key);
    if (filters.key_scale)    p.set('key_scale', filters.key_scale);
    if (filters.bpm_min)      p.set('bpm_min', filters.bpm_min);
    if (filters.bpm_max)      p.set('bpm_max', filters.bpm_max);
    if (filters.type === 'loop')    p.set('duration_min', '3');
    if (filters.type === 'oneshot') p.set('duration_max', '2.99');
    p.set('limit', String(LIMIT));
    p.set('offset', String(off));
    return p;
  }, [filters]);

  // ── Fetch: regular filename search ────────────────────────────────────────────
  const fetchFilename = useCallback(async (off: number, reset: boolean) => {
    const id = ++fetchId.current;
    setLoading(true);
    try {
      const r = await fetch(`${API}/api/search?${buildParams(off)}`, { signal: AbortSignal.timeout(8000) });
      if (!r.ok) throw new Error('err');
      const data = await r.json();
      if (id !== fetchId.current) return;
      setRawSamples(prev => reset ? data.results : [...prev, ...data.results]);
      setTotal(data.total);
      setOffset(off + data.results.length);
      setHasMore(off + data.results.length < data.total);
      setApiOffline(false);
    } catch {
      if (id === fetchId.current) setApiOffline(true);
    } finally {
      if (id === fetchId.current) setLoading(false);
    }
  }, [buildParams]);

  // ── Fetch: CLAP text search ───────────────────────────────────────────────────
  const fetchAI = useCallback(async (q: string) => {
    if (!q.trim()) { setSearchMode('filename'); return; }
    const id = ++fetchId.current;
    setLoading(true);
    setAiNote('Carregando modelo CLAP (pode demorar 30s na primeira vez)...');
    try {
      const params = new URLSearchParams({ q, top: '50' });
      if (filters.instrument)   params.set('instrument', filters.instrument);
      if (filters.style_folder) params.set('style_folder', filters.style_folder);
      const r = await fetch(`${API}/api/text-search?${params}`, { signal: AbortSignal.timeout(120000) });
      if (!r.ok) throw new Error('err');
      const data = await r.json();
      if (id !== fetchId.current) return;
      setRawSamples(data.results ?? []);
      setTotal(data.results?.length ?? 0);
      setHasMore(false);
      setAiNote(`${data.total_indexed?.toLocaleString('pt-BR') ?? 0} samples indexados com CLAP`);
    } catch {
      if (id === fetchId.current) {
        setAiNote('Erro no CLAP. Verifique se os embeddings foram gerados (compute_clap.py).');
      }
    } finally {
      if (id === fetchId.current) setLoading(false);
    }
  }, [filters.instrument, filters.style_folder]);

  // ── Fetch: find similar ───────────────────────────────────────────────────────
  const fetchSimilar = useCallback(async (sample: Sample) => {
    const id = ++fetchId.current;
    setLoading(true);
    setSimilarRef(sample);
    setSearchMode('similar');
    setAiNote('Buscando similares por CLAP embeddings...');
    try {
      const params = new URLSearchParams({ sample_id: String(sample.id), top: '40' });
      if (filters.instrument)   params.set('instrument', filters.instrument);
      if (filters.style_folder) params.set('style_folder', filters.style_folder);
      const r = await fetch(`${API}/api/similar?${params}`, { signal: AbortSignal.timeout(120000) });
      if (!r.ok) throw new Error('err');
      const data = await r.json();
      if (id !== fetchId.current) return;
      setRawSamples(data.similar ?? []);
      setTotal(data.similar?.length ?? 0);
      setHasMore(false);
      setAiNote(`Similares a: ${sample.filename}`);
    } catch {
      if (id === fetchId.current) setAiNote('Erro: embeddings não gerados. Rode compute_clap.py.');
    } finally {
      if (id === fetchId.current) setLoading(false);
    }
  }, [filters.instrument, filters.style_folder]);

  // ── Re-fetch on filter change (filename mode) ─────────────────────────────────
  useEffect(() => {
    if (searchMode === 'filename') {
      setOffset(0);
      fetchFilename(0, true);
    }
  }, [filters, searchMode, fetchFilename]);

  // ── Audio control ─────────────────────────────────────────────────────────────
  const playSample = useCallback(async (sample: Sample) => {
    const audio = audioRef.current;
    if (!audio) return;
    if (current?.id === sample.id) {
      if (isPlaying) { audio.pause(); } else { audio.play(); }
      return;
    }

    setDetectedBpm(null);
    setDetectedKey(null);
    const bpmRun = ++bpmRunRef.current;
    const keyRun = ++keyRunRef.current;
    if (keyIntervalRef.current) { clearInterval(keyIntervalRef.current); keyIntervalRef.current = null; }

    audio.src = `${API}/api/audio?path=${encodeURIComponent(sample.path)}`;
    audio.load();
    audio.play().catch(() => {});
    setCurrent(sample);
    setProgress(0);

    // ── BPM analyzer via Web Audio API ───────────────────────────────────────
    try {
      // AudioContext (created once and reused)
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioContext();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') await ctx.resume();

      // MediaElementSource (created once per <audio> element)
      if (!srcNodeRef.current) {
        srcNodeRef.current = ctx.createMediaElementSource(audio);
        srcNodeRef.current.connect(ctx.destination);
      }

      if (analyzerRef.current) {
        try { analyzerRef.current.disconnect(); } catch { /* ok */ }
      }

      const { createRealtimeBpmAnalyzer } = await import('realtime-bpm-analyzer');
      const bpmAnalyzer = await createRealtimeBpmAnalyzer(ctx, { continuousAnalysis: false });
      if (bpmRun !== bpmRunRef.current) {
        try { bpmAnalyzer.disconnect(); } catch { /* ok */ }
        return;
      }
      analyzerRef.current = bpmAnalyzer;
      srcNodeRef.current.connect(bpmAnalyzer.node);

      bpmAnalyzer.on('bpmStable', data => {
        if (bpmRun !== bpmRunRef.current) return;
        const tempo = data.bpm[0]?.tempo;
        if (tempo && tempo > 0) setDetectedBpm(Math.round(tempo));
      });

      // ── Key detection (samples sem key no DB) ──────────────────────────────
      if (!sample.key) {
        if (!keyAnalyserRef.current) {
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 8192;
          analyser.smoothingTimeConstant = 0.85;
          srcNodeRef.current!.connect(analyser);
          keyAnalyserRef.current = analyser;
        }
        const analyser = keyAnalyserRef.current;
        const votes: string[] = [];
        const iv = setInterval(() => {
          if (keyRun !== keyRunRef.current) { clearInterval(iv); return; }
          const chroma = chromaFromAnalyser(analyser);
          if (!chroma) return;
          const { key, scale } = detectKeyFromChroma(chroma);
          votes.push(`${key}:${scale}`);
          if (votes.length > 12) votes.shift();
          const counts: Record<string, number> = {};
          let max = 0, winner = '';
          for (const v of votes) {
            counts[v] = (counts[v] ?? 0) + 1;
            if (counts[v] > max) { max = counts[v]; winner = v; }
          }
          if (max >= 6) {
            const [k, s] = winner.split(':');
            if (keyRun === keyRunRef.current) setDetectedKey({ key: k, scale: s });
            clearInterval(iv);
            keyIntervalRef.current = null;
          }
        }, 500);
        keyIntervalRef.current = iv;
      }
    } catch {
      // BPM/key detection não-crítica — ignora silenciosamente
    }
  }, [current, isPlaying]);

  useEffect(() => {
    return () => {
      bpmRunRef.current += 1;
      keyRunRef.current += 1;
      if (analyzerRef.current) {
        try { analyzerRef.current.disconnect(); } catch { /* ok */ }
      }
      if (keyIntervalRef.current) clearInterval(keyIntervalRef.current);
    };
  }, []);

  // ── Batch fill keys ──────────────────────────────────────────────────────────
  const handleFillKeys = useCallback(async () => {
    if (fillKeysStatus === 'running') return;
    setFillKeysStatus('running');
    setFillKeysResult('');
    try {
      const r = await fetch(`${API}/api/analyze/fill-keys`, { method: 'POST' });
      const data = await r.json();
      if (data.status === 'already_running') {
        setFillKeysResult('já rodando...');
        setFillKeysStatus('idle');
        return;
      }
      // Poll stats until done via WebSocket event or just show running
      setFillKeysResult('rodando em background...');
      // Reconnect facets after a delay to pick up new keys
      setTimeout(() => {
        fetch(`${API}/api/facets`).then(r => r.json()).then(setFacets).catch(() => {});
        setFillKeysStatus('done');
        setFillKeysResult('concluído — recarregue os filtros');
      }, 15000);
    } catch {
      setFillKeysStatus('idle');
      setFillKeysResult('erro ao iniciar');
    }
  }, [fillKeysStatus]);

  // ── Salvar key detectada no DB ───────────────────────────────────────────────
  const handleSaveKey = useCallback(async () => {
    if (!current || !detectedKey || current.key) return;
    try {
      const qs = new URLSearchParams({ key: detectedKey.key, scale: detectedKey.scale });
      const r = await fetch(`${API}/api/samples/${current.id}/key?${qs}`, { method: 'PATCH' });
      if (!r.ok) return;
      const saved = await r.json();
      setCurrent(prev => prev ? { ...prev, key: saved.key, key_scale: saved.key_scale } : prev);
      setDetectedKey(null);
    } catch { /* não-crítico */ }
  }, [current, detectedKey]);

  const handleAudioEnded = useCallback(() => {
    setIsPlaying(false);
    if (!current) return;
    const idx = samples.findIndex(s => s.id === current.id);
    const next = samples[idx + 1];
    if (next) void playSample(next);
  }, [current, samples, playSample]);

  // ── Keyboard shortcuts ────────────────────────────────────────────────────────
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // Ignore when typing in inputs
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;

      if (e.code === 'Space') {
        e.preventDefault();
        const audio = audioRef.current;
        if (!audio || !current) return;
        if (isPlaying) audio.pause(); else audio.play();
      }
      if (e.code === 'ArrowDown' || e.code === 'ArrowUp') {
        e.preventDefault();
        if (!current || samples.length === 0) return;
        const idx = samples.findIndex(s => s.id === current.id);
        const next = e.code === 'ArrowDown'
          ? samples[Math.min(idx + 1, samples.length - 1)]
          : samples[Math.max(idx - 1, 0)];
        if (next && next.id !== current.id) playSample(next);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [current, isPlaying, samples, playSample]);

  const setFilter = (key: keyof Filters) => (val: string) => {
    setFilters(f => ({ ...f, [key]: val }));
    if (searchMode !== 'filename') { setSearchMode('filename'); setSimilarRef(null); }
  };

  const clearAll = () => {
    setFilters({ q: '', instrument: '', style_folder: '', key: '', key_scale: '', bpm_min: '', bpm_max: '', type: '' });
    setSearchMode('filename');
    setSimilarRef(null);
    setAiNote('');
  };

  const activeFilters = Object.values(filters).some(Boolean) || searchMode !== 'filename';

  // ── Column header sort toggle ─────────────────────────────────────────────────
  const toggleSort = (asc: SortKey, desc: SortKey) =>
    setSort(s => s === asc ? desc : s === desc ? 'default' : asc);

  const SortArrow = ({ asc, desc }: { asc: SortKey; desc: SortKey }) => (
    <span className="ml-0.5 text-zinc-600">
      {sort === asc ? '↑' : sort === desc ? '↓' : ''}
    </span>
  );

  // ── Offline screen ────────────────────────────────────────────────────────────
  if (apiOffline) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-zinc-950 gap-6 text-center px-8">
        <div className="text-4xl">🎛️</div>
        <div className="text-xl font-bold text-zinc-100 mb-1">Sample Scanner offline</div>
        <div className="text-sm text-zinc-400 mb-2">Inicie a FastAPI na porta 7337</div>
        <div className="bg-zinc-900 border border-zinc-700 rounded-xl px-6 py-4 text-left font-mono text-xs text-zinc-300 space-y-1">
          <div className="text-zinc-500"># Sample Scanner API (porta 7337)</div>
          <div>cd D:\1-SPLICER\9-CODIGO\2-music\audio-ai\sample-scanner</div>
          <div>.\start.ps1</div>
        </div>
        <button
          onClick={() => { setApiOffline(false); fetchFilename(0, true); }}
          className="px-5 py-2.5 bg-violet-600 hover:bg-violet-500 text-white rounded-xl text-sm font-medium transition"
        >
          Tentar novamente
        </button>
      </div>
    );
  }

  // ── Main UI ───────────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col h-screen bg-[#0c0c0e] text-zinc-100 select-none">

      {/* ── Search bar ── */}
      <div className="sticky top-0 z-20 bg-[#111114] border-b border-zinc-800/80 px-4 py-2.5 flex items-center gap-2">
        {/* Back to SAAS */}
        <Link
          href="/"
          className="shrink-0 w-7 h-7 rounded-lg flex items-center justify-center border border-zinc-800 text-zinc-600 hover:text-zinc-300 hover:border-zinc-600 transition-colors"
          title="Voltar ao SAAS"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m15 18-6-6 6-6"/></svg>
        </Link>

        {/* Mode toggle: filename vs AI */}
        <button
          onClick={() => {
            const next: SearchMode = searchMode === 'ai' ? 'filename' : 'ai';
            setSearchMode(next);
            setSimilarRef(null);
            if (next === 'ai' && filters.q) fetchAI(filters.q);
            if (next === 'filename') fetchFilename(0, true);
          }}
          title={searchMode === 'ai' ? 'Busca por IA (CLAP) — clique para voltar ao modo normal' : 'Ativar busca semântica por IA (CLAP)'}
          className={`shrink-0 w-7 h-7 rounded-lg flex items-center justify-center border transition-all
            ${searchMode === 'ai' || searchMode === 'similar'
              ? 'border-violet-500 bg-violet-500/20 text-violet-300'
              : 'border-zinc-700 text-zinc-500 hover:border-zinc-500 hover:text-zinc-300'}`}
        >
          <SparkleIcon />
        </button>

        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#52525b" strokeWidth="2" className="shrink-0">
          <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
        </svg>

        <input
          type="text"
          placeholder={
            searchMode === 'ai'
              ? 'Descreva o som: "dark punchy techno kick", "warm pad A minor 130bpm"...'
              : searchMode === 'similar'
              ? `Similares a: ${similarRef?.filename ?? ''}`
              : 'Buscar por nome de arquivo, pack, instrumento...'
          }
          value={filters.q}
          onChange={e => setFilter('q')(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter' && searchMode === 'ai') fetchAI(filters.q);
          }}
          className="flex-1 bg-transparent text-sm text-zinc-200 placeholder:text-zinc-600 focus:outline-none"
        />

        {searchMode === 'ai' && filters.q && (
          <button
            onClick={() => fetchAI(filters.q)}
            disabled={loading}
            className="shrink-0 px-3 h-7 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-medium transition-colors disabled:opacity-50"
          >
            Buscar
          </button>
        )}

        {(loading)
          ? <div className="w-4 h-4 rounded-full border border-zinc-700 border-t-violet-500 animate-spin shrink-0" />
          : <span className="text-xs text-zinc-600 tabular-nums shrink-0">{total.toLocaleString('pt-BR')} samples</span>
        }
      </div>

      {/* ── AI / Similar banner ── */}
      {(searchMode === 'ai' || searchMode === 'similar') && (
        <div className="bg-violet-950/40 border-b border-violet-800/40 px-4 py-1.5 flex items-center gap-2">
          <SparkleIcon />
          <span className="text-xs text-violet-300 flex-1">{aiNote || (searchMode === 'ai' ? 'Modo AI: descreva o som em texto e pressione Enter' : '')}</span>
          <button onClick={clearAll} className="text-xs text-violet-400 hover:text-violet-200 transition-colors">
            ✕ Voltar à busca normal
          </button>
        </div>
      )}

      {/* ── Filter bar ── */}
      <div className="sticky top-[45px] z-20 bg-[#111114] border-b border-zinc-800/80 px-4 py-2 flex items-center gap-2 overflow-x-auto">
        <FilterSelect label="Instrumento" value={filters.instrument} options={facets?.instruments ?? []} onChange={setFilter('instrument')} />
        <FilterSelect label="Gênero"      value={filters.style_folder} options={facets?.style_folders ?? []} onChange={setFilter('style_folder')} />
        <FilterSelect label="Key"          value={filters.key}          options={facets?.keys ?? []}           onChange={setFilter('key')} />
        <select
          value={filters.key_scale}
          onChange={e => setFilter('key_scale')(e.target.value)}
          className={`h-8 rounded-full px-3 text-xs border bg-transparent cursor-pointer appearance-none focus:outline-none transition-colors shrink-0
            ${filters.key_scale ? 'border-violet-500 text-violet-300' : 'border-zinc-700 text-zinc-400 hover:border-zinc-500'}`}
        >
          <option value="">Major/Minor</option>
          <option value="major">Major</option>
          <option value="minor">Minor</option>
        </select>

        <div className="flex items-center gap-1 border border-zinc-700 rounded-full px-3 h-8 shrink-0">
          <span className="text-xs text-zinc-500">BPM</span>
          <input type="number" placeholder="60"  value={filters.bpm_min} onChange={e => setFilter('bpm_min')(e.target.value)} className="w-10 bg-transparent text-xs text-zinc-300 focus:outline-none text-right" />
          <span className="text-zinc-600 text-xs">–</span>
          <input type="number" placeholder="200" value={filters.bpm_max} onChange={e => setFilter('bpm_max')(e.target.value)} className="w-10 bg-transparent text-xs text-zinc-300 focus:outline-none" />
        </div>

        <div className="flex rounded-full border border-zinc-700 overflow-hidden h-8 shrink-0">
          {(['', 'loop', 'oneshot'] as const).map(t => (
            <button key={t} onClick={() => setFilter('type')(t)}
              className={`px-3 text-xs transition-colors ${filters.type === t ? 'bg-violet-600 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}>
              {t === '' ? 'All' : t === 'loop' ? 'Loops' : 'One-shots'}
            </button>
          ))}
        </div>

        <div className="ml-auto flex items-center gap-2 shrink-0">
          {/* Fill keys batch */}
          <button
            onClick={handleFillKeys}
            disabled={fillKeysStatus === 'running'}
            title="Detectar tonalidade de todos os samples sem key (usa chroma do DB)"
            className={`flex items-center gap-1.5 h-8 px-3 rounded-full border text-xs transition-colors
              ${fillKeysStatus === 'running'
                ? 'border-cyan-700 text-cyan-600 cursor-wait'
                : fillKeysStatus === 'done'
                ? 'border-cyan-600 text-cyan-400'
                : 'border-zinc-700 text-zinc-500 hover:border-cyan-700 hover:text-cyan-400'}`}
          >
            {fillKeysStatus === 'running' ? '⏳' : '🎵'} Keys
          </button>
          {fillKeysResult && (
            <span className="text-[10px] text-zinc-600">{fillKeysResult}</span>
          )}
          {/* Favorites toggle */}
          <button
            onClick={() => setShowFavs(v => !v)}
            className={`flex items-center gap-1.5 h-8 px-3 rounded-full border text-xs transition-colors
              ${showFavs
                ? 'border-pink-500 bg-pink-500/10 text-pink-300'
                : 'border-zinc-700 text-zinc-500 hover:border-zinc-500 hover:text-zinc-300'}`}
          >
            <HeartIcon filled={showFavs} />
            {favs.size > 0 && <span>{favs.size}</span>}
            <span>{showFavs ? 'Saved' : 'Favorites'}</span>
          </button>

          {activeFilters && !showFavs && (
            <button onClick={clearAll} className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors">
              Limpar filtros
            </button>
          )}
        </div>
      </div>

      {/* ── Column headers ── */}
      <div
        className="grid items-center gap-2 px-3 h-8 border-b border-zinc-800/60 text-[10px] text-zinc-600 uppercase tracking-widest"
        style={{ gridTemplateColumns: '8px 36px 1fr 68px 50px 60px 50px 72px' }}
      >
        <div /><div />
        <div>Arquivo</div>
        <div />
        <button className="text-right hover:text-zinc-400 transition-colors" onClick={() => toggleSort('dur_asc', 'dur_desc')}>
          Dur <SortArrow asc="dur_asc" desc="dur_desc" />
        </button>
        <button className="text-right hover:text-zinc-400 transition-colors" onClick={() => setSort(s => s === 'key' ? 'default' : 'key')}>
          Key {sort === 'key' && <span className="text-zinc-600">↑</span>}
        </button>
        <button className="text-right hover:text-zinc-400 transition-colors" onClick={() => toggleSort('bpm_asc', 'bpm_desc')}>
          BPM <SortArrow asc="bpm_asc" desc="bpm_desc" />
        </button>
        <div />
      </div>

      {/* ── Sample list ── */}
      <div className="flex-1 overflow-y-auto" style={{ paddingBottom: current ? 64 : 0 }}>
        {samples.map(s => (
          <SampleRow
            key={s.id}
            sample={s}
            isPlaying={current?.id === s.id && isPlaying}
            isFav={favs.has(s.id)}
            onPlay={playSample}
            onFindSimilar={fetchSimilar}
            onToggleFav={toggleFav}
          />
        ))}

        {hasMore && searchMode === 'filename' && (
          <div className="flex justify-center py-6">
            <button
              onClick={() => fetchFilename(offset, false)}
              disabled={loading}
              className="px-6 py-2 rounded-full border border-zinc-700 text-sm text-zinc-400 hover:border-zinc-500 hover:text-zinc-200 transition-colors disabled:opacity-50"
            >
              {loading ? 'Carregando...' : `Carregar mais (${(total - offset).toLocaleString('pt-BR')} restantes)`}
            </button>
          </div>
        )}

        {!loading && samples.length === 0 && (
          <div className="flex flex-col items-center justify-center h-48 text-zinc-600 text-sm gap-2">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
            </svg>
            {searchMode === 'ai'
              ? 'Digite uma descrição e pressione Buscar (ex: "dark punchy kick")'
              : 'Nenhum sample encontrado com esses filtros'}
          </div>
        )}
      </div>

      {/* ── Audio element ── */}
      <audio
        ref={audioRef}
        onTimeUpdate={() => {
          const a = audioRef.current;
          if (a?.duration) setProgress(a.currentTime / a.duration);
        }}
        onEnded={handleAudioEnded}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
      />

      {/* ── Player bar ── */}
      {current && (
        <PlayerBar
          sample={current}
          isPlaying={isPlaying}
          progress={progress}
          detectedBpm={detectedBpm}
          detectedKey={detectedKey}
          onSaveKey={handleSaveKey}
          onPlayPause={() => {
            const a = audioRef.current;
            if (!a) return;
            if (isPlaying) a.pause();
            else a.play();
          }}
          onSeek={pct => { const a = audioRef.current; if (a?.duration) a.currentTime = pct * a.duration; }}
        />
      )}
    </div>
  );
}
