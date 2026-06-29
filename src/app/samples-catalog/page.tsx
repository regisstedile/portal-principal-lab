'use client';

import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  ArrowLeft, Search, Layers, ExternalLink, RefreshCw,
  Grid3X3, List, Tag, Zap, Play, Pause, ChevronRight,
  FolderOpen, Music, Volume2, X,
} from 'lucide-react';
import Link from 'next/link';

// ── Types ─────────────────────────────────────────────────────────────────────

interface PackItem {
  pack:        string;
  genero:      string;
  genre_label: string;
  label:       string;
  title:       string;
  formats:     string[];
  year:        number | null;
  arqs:        number;
  tamanho_mb:  number;
  // enriched
  url:         string;
  image_url:   string;
  description: string;
  bpm:         string;
  content:     Record<string, number>;
  style_tags:  string[];
}

interface Stats {
  total:        number;
  enriched:     number;
  generos:      Record<string, number>;
  labels:       number;
  formats:      Record<string, number>;
  enriched_file: string | null;
}

// ── Constants ─────────────────────────────────────────────────────────────────

const GENRE_IDS = [
  '1-MELODIC-TECHNO', '2-PROGRESSIVE-HOUSE', '3-DEEP-HOUSE',
  '4-TECHNO', '5-BRAZILIAN-BASS', '6-AFRO-HOUSE',
];

const GENRE_COLORS: Record<string, string> = {
  '1-MELODIC-TECHNO':    'bg-violet-900/50 text-violet-300 border-violet-700/50',
  '2-PROGRESSIVE-HOUSE': 'bg-sky-900/50 text-sky-300 border-sky-700/50',
  '3-DEEP-HOUSE':        'bg-blue-900/50 text-blue-300 border-blue-700/50',
  '4-TECHNO':            'bg-rose-900/50 text-rose-300 border-rose-700/50',
  '5-BRAZILIAN-BASS':    'bg-amber-900/50 text-amber-300 border-amber-700/50',
  '6-AFRO-HOUSE':        'bg-emerald-900/50 text-emerald-300 border-emerald-700/50',
};

const GENRE_TAB_ACTIVE: Record<string, string> = {
  '1-MELODIC-TECHNO':    'bg-violet-500 text-white',
  '2-PROGRESSIVE-HOUSE': 'bg-sky-500 text-white',
  '3-DEEP-HOUSE':        'bg-blue-500 text-white',
  '4-TECHNO':            'bg-rose-500 text-white',
  '5-BRAZILIAN-BASS':    'bg-amber-500 text-black',
  '6-AFRO-HOUSE':        'bg-emerald-500 text-black',
};

// Fallback gradient per genre when no image available
const GENRE_GRADIENT: Record<string, string> = {
  '1-MELODIC-TECHNO':    'from-violet-900 to-indigo-950',
  '2-PROGRESSIVE-HOUSE': 'from-sky-900 to-blue-950',
  '3-DEEP-HOUSE':        'from-blue-900 to-slate-950',
  '4-TECHNO':            'from-rose-900 to-gray-950',
  '5-BRAZILIAN-BASS':    'from-amber-900 to-orange-950',
  '6-AFRO-HOUSE':        'from-emerald-900 to-teal-950',
};

const FORMAT_COLORS: Record<string, string> = {
  WAV:       'bg-lime-900/40 text-lime-300',
  MIDI:      'bg-sky-900/40 text-sky-300',
  SERUM:     'bg-violet-900/40 text-violet-300',
  'SERUM 2': 'bg-violet-900/40 text-violet-300',
  DIVA:      'bg-pink-900/40 text-pink-300',
  SPIRE:     'bg-orange-900/40 text-orange-300',
  SYLENTH1:  'bg-cyan-900/40 text-cyan-300',
  SYLENTH:   'bg-cyan-900/40 text-cyan-300',
  TUTORIAL:  'bg-gray-800 text-gray-400',
};

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatSize(mb: number): string {
  if (!mb) return '';
  return mb >= 1000 ? `${(mb / 1024).toFixed(1)} GB` : `${mb.toFixed(0)} MB`;
}

function formatContent(content: Record<string, number>): string {
  if (!content || Object.keys(content).length === 0) return '';
  return Object.entries(content)
    .map(([k, v]) => `${v} ${k.replace(/_/g, ' ')}`)
    .join(' · ');
}

function labelInitials(label: string): string {
  return label
    .split(/\s+/)
    .filter(w => w.length > 2)
    .slice(0, 2)
    .map(w => w[0].toUpperCase())
    .join('');
}

// Cover art: image when available, gradient + initials fallback
function CoverArt({ item }: { item: PackItem }) {
  const gradient = GENRE_GRADIENT[item.genero] ?? 'from-gray-800 to-gray-950';
  const initials = labelInitials(item.label);

  if (item.image_url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={item.image_url}
        alt={item.title}
        className="w-full aspect-square object-cover rounded-lg"
        onError={e => {
          const el = e.currentTarget;
          el.style.display = 'none';
          el.nextElementSibling?.classList.remove('hidden');
        }}
      />
    );
  }

  return (
    <div className={`w-full aspect-square rounded-lg bg-gradient-to-br ${gradient} flex items-center justify-center`}>
      <span className="text-2xl font-black text-white/20 tracking-tighter select-none">{initials}</span>
    </div>
  );
}

// ── Audio types ───────────────────────────────────────────────────────────────

interface AudioFile {
  name:    string;
  relPath: string;
  size:    number;
  ext:     string;
}

interface FilesResponse {
  dirs:  { name: string; path: string }[];
  files: AudioFile[];
  total: number;
}

// ── Mini audio player (floating bar) ─────────────────────────────────────────

interface NowPlaying { file: AudioFile; pack: string }

function MiniPlayer({ now, onClose }: { now: NowPlaying; onClose: () => void }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying]   = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError]       = useState('');

  const src = `/api/samples-audio?path=${encodeURIComponent(now.file.relPath)}`;

  // Load and play whenever the src changes
  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    setProgress(0);
    setError('');
    setPlaying(false);
    el.pause();
    el.src = src;
    el.load();                                       // must call load() after setting src
    const onCanPlay = () => { el.play().catch(err => setError(String(err))); };
    const onPlay    = () => setPlaying(true);
    const onPause   = () => setPlaying(false);
    const onTime    = () => setProgress(el.duration ? (el.currentTime / el.duration) * 100 : 0);
    const onEnd     = () => { setPlaying(false); setProgress(100); };
    const onErr     = () => setError(`Erro ao carregar: ${el.error?.message ?? 'desconhecido'}`);
    el.addEventListener('canplay',    onCanPlay, { once: true });
    el.addEventListener('play',       onPlay);
    el.addEventListener('pause',      onPause);
    el.addEventListener('timeupdate', onTime);
    el.addEventListener('ended',      onEnd);
    el.addEventListener('error',      onErr);
    return () => {
      el.removeEventListener('canplay',    onCanPlay);
      el.removeEventListener('play',       onPlay);
      el.removeEventListener('pause',      onPause);
      el.removeEventListener('timeupdate', onTime);
      el.removeEventListener('ended',      onEnd);
      el.removeEventListener('error',      onErr);
    };
  }, [src]);

  const toggle = () => {
    const el = audioRef.current;
    if (!el) return;
    if (playing) el.pause(); else el.play().catch(err => setError(String(err)));
  };

  const seek = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = audioRef.current;
    if (!el || !el.duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    el.currentTime = ((e.clientX - rect.left) / rect.width) * el.duration;
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 bg-gray-950/95 backdrop-blur border-t border-gray-800 px-6 py-3 flex items-center gap-4">
      {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
      <audio ref={audioRef} preload="auto" />
      <button onClick={toggle} className="w-8 h-8 rounded-full bg-violet-600 hover:bg-violet-500 flex items-center justify-center shrink-0 transition-colors">
        {playing ? <Pause className="w-3.5 h-3.5 text-white" /> : <Play className="w-3.5 h-3.5 text-white ml-0.5" />}
      </button>
      <div className="flex-1 min-w-0">
        <p className="text-xs text-gray-300 truncate font-medium">{now.file.name}</p>
        {error
          ? <p className="text-[10px] text-red-400 truncate">{error}</p>
          : <p className="text-[10px] text-gray-600 truncate">{now.pack}</p>
        }
        <div className="mt-1.5 h-1 bg-gray-800 rounded-full cursor-pointer" onClick={seek}>
          <div className="h-full bg-violet-500 rounded-full" style={{ width: `${progress}%` }} />
        </div>
      </div>
      <Volume2 className="w-4 h-4 text-gray-600 shrink-0" />
      <button onClick={onClose} className="text-gray-600 hover:text-gray-400 transition-colors shrink-0">
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}

// ── Pack file browser ─────────────────────────────────────────────────────────

function PackBrowser({
  item, onPlay, nowPlaying,
}: {
  item: PackItem;
  onPlay: (f: AudioFile) => void;
  nowPlaying: AudioFile | null;
}) {
  const [data, setData]       = useState<FilesResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [subdir, setSubdir]   = useState('');

  const load = useCallback((sd = '') => {
    setLoading(true);
    const params = new URLSearchParams({ genero: item.genero, pack: item.pack });
    if (sd) params.set('subdir', sd);
    fetch(`/api/samples-files?${params}`)
      .then(r => r.json())
      .then(d => { setData(d); setSubdir(sd); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [item.genero, item.pack]);

  useEffect(() => { load(''); }, [load]);

  if (loading) return <div className="py-4 text-center text-xs text-gray-600 flex items-center justify-center gap-2"><RefreshCw className="w-3 h-3 animate-spin" />Carregando...</div>;
  if (!data)   return <div className="py-4 text-center text-xs text-gray-600">Nenhum arquivo encontrado</div>;

  return (
    <div className="border-t border-gray-800/60 bg-gray-950/80">
      {/* Breadcrumb */}
      {subdir && (
        <div className="flex items-center gap-1 px-3 py-1.5 border-b border-gray-800/40 text-[10px] text-gray-600">
          <button onClick={() => load('')} className="hover:text-gray-400 transition-colors">{item.title}</button>
          <ChevronRight className="w-3 h-3" />
          <span className="text-gray-400">{subdir}</span>
        </div>
      )}

      {/* Subdirs */}
      {data.dirs.length > 0 && (
        <div className="p-2 space-y-0.5">
          {data.dirs.map(d => (
            <button key={d.name} onClick={() => load(d.path)}
              className="w-full flex items-center gap-2 px-2 py-1.5 rounded hover:bg-gray-800/60 transition-colors text-left">
              <FolderOpen className="w-3 h-3 text-amber-500 shrink-0" />
              <span className="text-xs text-gray-400 truncate">{d.name}</span>
            </button>
          ))}
        </div>
      )}

      {/* Files */}
      {data.files.length > 0 && (
        <div className="p-2 space-y-0.5 max-h-52 overflow-y-auto">
          {data.files.map(f => {
            const active = nowPlaying?.relPath === f.relPath;
            return (
              <button key={f.relPath} onClick={() => onPlay(f)}
                className={`w-full flex items-center gap-2 px-2 py-1.5 rounded transition-colors text-left group/f ${
                  active ? 'bg-violet-900/40 text-violet-300' : 'hover:bg-gray-800/60 text-gray-400'
                }`}
              >
                {active
                  ? <Pause className="w-3 h-3 shrink-0 text-violet-400" />
                  : <Play  className="w-3 h-3 shrink-0 opacity-0 group-hover/f:opacity-100 transition-opacity text-gray-500" />
                }
                <Music className={`w-3 h-3 shrink-0 ${active ? 'hidden' : 'block group-hover/f:hidden'}`} />
                <span className="flex-1 text-xs truncate">{f.name}</span>
                <span className="text-[10px] text-gray-700 shrink-0 uppercase">{f.ext}</span>
              </button>
            );
          })}
        </div>
      )}

      {data.total > data.files.length + data.dirs.length && (
        <p className="px-3 pb-2 text-[10px] text-gray-700 text-center">
          +{data.total - data.files.length - data.dirs.length} itens não listados
        </p>
      )}
    </div>
  );
}

// ── Pack Card ─────────────────────────────────────────────────────────────────

function PackCard({ item, onPlay, nowPlaying }: {
  item: PackItem;
  onPlay: (f: AudioFile, pack: string) => void;
  nowPlaying: AudioFile | null;
}) {
  const [expanded, setExpanded] = useState(false);
  const genreColor = GENRE_COLORS[item.genero] ?? 'bg-gray-800 text-gray-400 border-gray-700';
  const gradient   = GENRE_GRADIENT[item.genero] ?? 'from-gray-800 to-gray-950';
  const initials   = labelInitials(item.label);

  return (
    <div className={`bg-gray-900 border rounded-xl overflow-hidden transition-all flex flex-col group ${expanded ? 'border-violet-700/50' : 'border-gray-800 hover:border-gray-600'}`}>
      {/* Cover art — click to expand/collapse browser */}
      <div className="relative shrink-0 cursor-pointer" onClick={() => setExpanded(v => !v)}>
        {item.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.image_url}
            alt={item.title}
            className="w-full aspect-square object-cover"
            onError={e => {
              const img = e.currentTarget;
              img.style.display = 'none';
              (img.nextElementSibling as HTMLElement | null)?.classList.remove('hidden');
            }}
          />
        ) : null}
        {/* Gradient fallback — shown when no image or image fails */}
        <div className={`${item.image_url ? 'hidden' : ''} w-full aspect-square bg-gradient-to-br ${gradient} flex items-center justify-center`}>
          <span className="text-4xl font-black text-white/15 tracking-tighter select-none">{initials}</span>
        </div>

        {/* Overlay: genre badge top-left, link top-right */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/20 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
        <span className={`absolute top-2 left-2 text-[9px] px-1.5 py-0.5 rounded border backdrop-blur-sm ${genreColor}`}>
          {item.genre_label}
        </span>
        {item.url && (
          <a href={item.url} target="_blank" rel="noreferrer"
            className="absolute top-2 right-2 bg-black/60 backdrop-blur-sm text-sky-400 hover:text-sky-200 p-1 rounded-md transition-colors"
            onClick={e => e.stopPropagation()}>
            <ExternalLink className="w-3 h-3" />
          </a>
        )}
        {/* BPM badge bottom-left */}
        {item.bpm && (
          <span className="absolute bottom-2 left-2 flex items-center gap-1 text-[10px] bg-black/70 backdrop-blur-sm text-lime-400 px-1.5 py-0.5 rounded font-mono opacity-0 group-hover:opacity-100 transition-opacity">
            <Zap className="w-2.5 h-2.5" />{item.bpm} BPM
          </span>
        )}
        {/* Play hint center */}
        <div className={`absolute inset-0 flex items-center justify-center transition-opacity ${expanded ? 'opacity-0' : 'opacity-0 group-hover:opacity-100'}`}>
          <div className="bg-black/50 backdrop-blur-sm rounded-full p-3">
            <Play className="w-6 h-6 text-white ml-0.5" />
          </div>
        </div>
      </div>

      {/* Info */}
      <div className="p-3 flex flex-col gap-1.5 flex-1">
        <p className="text-[10px] text-gray-500 uppercase tracking-wide font-medium truncate">{item.label}</p>
        <p className="text-sm font-semibold text-gray-100 leading-snug group-hover:text-white line-clamp-2">
          {item.title}
        </p>

        {/* Description */}
        {item.description && (
          <p className="text-[11px] text-gray-500 leading-relaxed line-clamp-2 mt-0.5">
            {item.description}
          </p>
        )}

        {/* Content counts */}
        {formatContent(item.content) && (
          <p className="text-[10px] text-gray-600">{formatContent(item.content)}</p>
        )}

        {/* Style tags */}
        {item.style_tags.length > 0 && (
          <div className="flex items-center gap-1 flex-wrap mt-0.5">
            {item.style_tags.slice(0, 4).map(t => (
              <span key={t} className="text-[9px] bg-gray-800/80 text-gray-500 px-1.5 py-0.5 rounded-full">
                {t}
              </span>
            ))}
          </div>
        )}

        {/* Formats + meta */}
        <div className="flex items-center gap-1 flex-wrap mt-auto pt-1.5 border-t border-gray-800/50">
          {item.formats.slice(0, 4).map(f => (
            <span key={f} className={`text-[9px] px-1.5 py-0.5 rounded font-medium uppercase ${FORMAT_COLORS[f] ?? 'bg-gray-800 text-gray-500'}`}>
              {f}
            </span>
          ))}
          <span className="ml-auto text-[10px] text-gray-700">
            {item.tamanho_mb > 0 ? formatSize(item.tamanho_mb) : ''}
            {item.arqs > 0 ? ` · ${item.arqs} arqs` : ''}
          </span>
        </div>
      </div>

      {/* File browser — shown when expanded */}
      {expanded && (
        <PackBrowser
          item={item}
          onPlay={f => onPlay(f, `${item.label} — ${item.title}`)}
          nowPlaying={nowPlaying}
        />
      )}
    </div>
  );
}

// ── Pack Row (list view) ──────────────────────────────────────────────────────

function PackRow({ item }: { item: PackItem }) {
  const genreColor = GENRE_COLORS[item.genero] ?? 'bg-gray-800 text-gray-400 border-gray-700';
  const gradient   = GENRE_GRADIENT[item.genero] ?? 'from-gray-800 to-gray-950';
  const initials   = labelInitials(item.label);

  return (
    <div className="flex items-center gap-3 px-4 py-2.5 border-b border-gray-800/40 hover:bg-gray-900/50 transition-colors group">
      {/* Thumbnail */}
      <div className="w-9 h-9 rounded shrink-0 overflow-hidden">
        {item.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.image_url} alt="" className="w-full h-full object-cover"
            onError={e => {
              const img = e.currentTarget;
              img.style.display = 'none';
              (img.nextElementSibling as HTMLElement | null)?.classList.remove('hidden');
            }}
          />
        ) : null}
        <div className={`${item.image_url ? 'hidden' : ''} w-full h-full bg-gradient-to-br ${gradient} flex items-center justify-center`}>
          <span className="text-[9px] font-black text-white/30">{initials}</span>
        </div>
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-baseline gap-2">
          <span className="text-[10px] text-gray-600 shrink-0">{item.label}</span>
          <span className="text-sm text-gray-200 truncate group-hover:text-white font-medium">{item.title}</span>
        </div>
        {item.bpm && (
          <span className="text-[10px] text-lime-600 font-mono">{item.bpm} BPM</span>
        )}
      </div>

      <div className="flex items-center gap-1 shrink-0">
        {item.formats.slice(0, 3).map(f => (
          <span key={f} className={`text-[9px] px-1 py-0.5 rounded ${FORMAT_COLORS[f] ?? 'bg-gray-800 text-gray-500'}`}>{f}</span>
        ))}
      </div>

      <span className={`text-[9px] px-1.5 py-0.5 rounded border shrink-0 ${genreColor}`}>
        {item.genre_label}
      </span>

      <span className="text-[10px] text-gray-600 w-14 text-right shrink-0">{formatSize(item.tamanho_mb)}</span>

      {item.url
        ? <a href={item.url} target="_blank" rel="noreferrer" className="text-sky-700 hover:text-sky-400 shrink-0"><ExternalLink className="w-3 h-3" /></a>
        : <span className="w-3 shrink-0" />
      }
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function SamplesCatalogPage() {
  const [items, setItems]     = useState<PackItem[]>([]);
  const [stats, setStats]     = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState('');

  const [query, setQuery]               = useState('');
  const [activeGenre, setActiveGenre]   = useState('all');
  const [activeFormat, setActiveFormat] = useState('all');
  const [activeLabel, setActiveLabel]   = useState('all');
  const [viewMode, setViewMode]         = useState<'grid' | 'list'>('grid');
  const [onlyEnriched, setOnlyEnriched] = useState(false);
  const [nowPlaying, setNowPlaying]     = useState<NowPlaying | null>(null);

  useEffect(() => {
    fetch('/api/samples-catalog')
      .then(async r => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error ?? 'Erro ao carregar');
        setItems(d.items);
        setStats(d.stats);
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const topLabels = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const it of items) counts[it.label] = (counts[it.label] ?? 0) + 1;
    return Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([l]) => l);
  }, [items]);

  const allFormats = useMemo(() => {
    const s = new Set<string>();
    items.forEach(i => i.formats.forEach(f => s.add(f)));
    return [...s].sort();
  }, [items]);

  const filtered = useMemo(() => items.filter(item => {
    if (activeGenre !== 'all' && item.genero !== activeGenre) return false;
    if (activeFormat !== 'all' && !item.formats.includes(activeFormat)) return false;
    if (activeLabel !== 'all' && item.label !== activeLabel) return false;
    if (onlyEnriched && !item.url) return false;
    if (query) {
      const q = query.toLowerCase();
      return (
        item.title.toLowerCase().includes(q) ||
        item.label.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.style_tags.some(t => t.includes(q))
      );
    }
    return true;
  }), [items, activeGenre, activeFormat, activeLabel, onlyEnriched, query]);

  return (
    <div className="min-h-screen bg-black text-white flex flex-col">
      {/* Top bar */}
      <div className="border-b border-gray-800/60 px-6 py-4 flex items-center gap-3 shrink-0">
        <Link href="/" className="text-gray-500 hover:text-gray-300 transition-colors">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <Layers className="w-5 h-5 text-violet-400" />
        <h1 className="text-sm font-semibold text-gray-200">Sample Packs Catalog</h1>
        {stats && (
          <span className="text-xs text-gray-600">
            {stats.total} packs · {stats.enriched} enriquecidos
            {stats.enriched_file && <span className="text-sky-800"> · {stats.enriched_file}</span>}
          </span>
        )}
        <div className="ml-auto flex items-center gap-2">
          <button
            onClick={() => setOnlyEnriched(v => !v)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs transition-colors ${
              onlyEnriched ? 'bg-violet-600 text-white' : 'text-gray-600 hover:text-gray-400 bg-gray-900'
            }`}
            title="Mostrar apenas packs com descrição"
          >
            <Tag className="w-3 h-3" />enriched
          </button>
          <button
            onClick={() => setViewMode(v => v === 'grid' ? 'list' : 'grid')}
            className="text-gray-600 hover:text-gray-300 transition-colors"
          >
            {viewMode === 'grid' ? <List className="w-4 h-4" /> : <Grid3X3 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Genre tabs */}
      <div className="border-b border-gray-800/40 px-6 py-3 flex items-center gap-1.5 overflow-x-auto shrink-0">
        <button
          onClick={() => setActiveGenre('all')}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors shrink-0 ${
            activeGenre === 'all' ? 'bg-gray-700 text-white' : 'text-gray-500 hover:text-gray-300 hover:bg-gray-900'
          }`}
        >
          Todos {stats && <span className="opacity-50">{stats.total}</span>}
        </button>
        {GENRE_IDS.map(g => (
          <button
            key={g}
            onClick={() => setActiveGenre(g)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors shrink-0 ${
              activeGenre === g
                ? GENRE_TAB_ACTIVE[g] ?? 'bg-gray-700 text-white'
                : 'text-gray-500 hover:text-gray-300 hover:bg-gray-900'
            }`}
          >
            {items.find(i => i.genero === g)?.genre_label ?? g.replace(/^\d-/, '')}
            {stats && <span className="ml-1 opacity-50">{stats.generos[g] ?? 0}</span>}
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="border-b border-gray-800/30 px-6 py-2.5 flex items-center gap-3 shrink-0 flex-wrap">
        <div className="flex items-center gap-2 bg-gray-900 border border-gray-700/40 rounded-lg px-3 py-1.5 w-56">
          <Search className="w-3 h-3 text-gray-500 shrink-0" />
          <input
            className="flex-1 bg-transparent text-xs text-gray-300 outline-none placeholder:text-gray-600"
            placeholder="Buscar pack, label, estilo..."
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
        </div>

        <div className="flex items-center gap-1 flex-wrap">
          {['all', ...allFormats].map(f => (
            <button
              key={f}
              onClick={() => setActiveFormat(f)}
              className={`px-2 py-0.5 rounded text-[10px] uppercase font-medium transition-colors ${
                activeFormat === f
                  ? 'bg-gray-600 text-white'
                  : 'text-gray-600 hover:text-gray-400 hover:bg-gray-900'
              }`}
            >
              {f === 'all' ? 'Formato' : f}
              {f !== 'all' && stats && <span className="ml-0.5 opacity-50">{stats.formats[f] ?? 0}</span>}
            </button>
          ))}
        </div>

        {topLabels.length > 0 && (
          <select
            value={activeLabel}
            onChange={e => setActiveLabel(e.target.value)}
            className="ml-auto text-xs bg-gray-900 border border-gray-700/40 text-gray-400 rounded-lg px-2 py-1.5 outline-none"
          >
            <option value="all">Label (todas)</option>
            {topLabels.map(l => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>
        )}
      </div>

      {/* Content */}
      <div className={`flex-1 overflow-y-auto ${nowPlaying ? 'pb-16' : ''}`}>
        {loading && (
          <div className="flex items-center justify-center h-64 gap-3 text-gray-600">
            <RefreshCw className="w-5 h-5 animate-spin" />
            <span className="text-sm">Carregando catálogo...</span>
          </div>
        )}

        {error && (
          <div className="flex items-center justify-center h-64">
            <p className="text-sm text-red-400">{error}</p>
          </div>
        )}

        {!loading && !error && filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center h-64 gap-2 text-gray-700">
            <p className="text-sm">Nenhum pack encontrado</p>
            {onlyEnriched && (
              <p className="text-xs text-gray-600 text-center max-w-md">
                Rode o scraper para enriquecer:{' '}
                <code className="bg-gray-900 px-1 py-0.5 rounded text-gray-500">
                  python D:\1-SPLICER\scrape_samples_enriched.py --scrape
                </code>
              </p>
            )}
          </div>
        )}

        {!loading && !error && filtered.length > 0 && (
          <>
            {viewMode === 'grid' ? (
              <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                {filtered.map((item, i) => (
                  <PackCard
                    key={`${item.genero}-${item.pack}-${i}`}
                    item={item}
                    onPlay={(f, packName) => setNowPlaying({ file: f, pack: packName })}
                    nowPlaying={nowPlaying?.file ?? null}
                  />
                ))}
              </div>
            ) : (
              <div>
                <div className="flex items-center gap-3 px-4 py-2 bg-gray-950/80 border-b border-gray-800/50 sticky top-0">
                  <span className="w-3.5 shrink-0" />
                  <span className="flex-1 text-[10px] text-gray-600 uppercase">Pack</span>
                  <span className="text-[10px] text-gray-600 uppercase w-28 shrink-0">Formatos</span>
                  <span className="text-[10px] text-gray-600 uppercase w-24 shrink-0">Gênero</span>
                  <span className="text-[10px] text-gray-600 uppercase w-14 text-right shrink-0">Tamanho</span>
                  <span className="w-3 shrink-0" />
                </div>
                {filtered.map((item, i) => (
                  <PackRow key={`${item.genero}-${item.pack}-${i}`} item={item} />
                ))}
              </div>
            )}

            <div className="px-6 py-3 border-t border-gray-800/40 text-center">
              <span className="text-xs text-gray-700">
                {filtered.length} de {items.length} packs
              </span>
            </div>
          </>
        )}
      </div>

      {/* Floating mini player */}
      {nowPlaying && (
        <MiniPlayer now={nowPlaying} onClose={() => setNowPlaying(null)} />
      )}
    </div>
  );
}
