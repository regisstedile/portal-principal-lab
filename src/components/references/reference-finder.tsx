'use client';

import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Music, Disc, Zap, TrendingUp, Gamepad2, RefreshCw, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';

// ── Types ─────────────────────────────────────────────────────────────────────
type Track = {
  id: number; title: string; artist: string; year: number | null;
  bpm: number | null; key_name: string | null; mode_name: string | null;
  camelot: string | null; camelot_note: string | null;
  energy: number | null; danceability: number | null; valence: number | null;
  instrumentalness: number | null; popularity: number | null; genres: string[];
};

type GenreStats = {
  genre: string; count: number;
  bpm_avg: number; bpm_min: number; bpm_max: number;
  energy_avg: number; danceability_avg: number; valence_avg: number;
  major_pct: number;
  top_camelot: { cam: string; note: string; count: number }[];
};

const ELECTRONIC_GENRES = [
  'Melodic Techno','Progressive House','Deep House','Tech House',
  'Techno','Afro House','EDM','Trance','House','Minimal Techno',
  'Electro House','Big Room','Drum & Bass','Dubstep',
];

const MOOD_OPTIONS = [
  { value: 'dark',    label: 'Dark', color: 'bg-purple-900 text-purple-200' },
  { value: 'happy',   label: 'Happy', color: 'bg-yellow-900 text-yellow-200' },
  { value: 'hypnotic',label: 'Hypnotic', color: 'bg-blue-900 text-blue-200' },
  { value: 'neutral', label: 'Neutral', color: 'bg-gray-700 text-gray-200' },
];

const ENERGY_OPTIONS = [
  { value: 'high', label: 'High Energy' },
  { value: 'mid',  label: 'Mid Energy' },
  { value: 'low',  label: 'Low Energy' },
];

// ── Helpers ───────────────────────────────────────────────────────────────────
function EnergyBar({ value, label }: { value: number | null; label: string }) {
  if (value == null) return null;
  const pct = Math.round(value * 100);
  const color = pct > 75 ? 'bg-lime-400' : pct > 50 ? 'bg-yellow-400' : 'bg-blue-400';
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-xs text-gray-400 w-12">{label}</span>
      <div className="flex-1 h-1 bg-gray-700 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs text-gray-400 w-8 text-right">{pct}%</span>
    </div>
  );
}

function CamelotBadge({ cam, note }: { cam: string | null; note: string | null }) {
  if (!cam) return null;
  const isMinor = cam.endsWith('A');
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-mono font-bold
      ${isMinor ? 'bg-purple-900/60 text-purple-300' : 'bg-emerald-900/60 text-emerald-300'}`}>
      {cam}
      {note && <span className="font-normal opacity-70">{note}</span>}
    </span>
  );
}

function TrackCard({ track, onUse }: { track: Track; onUse?: (t: Track) => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gray-800/60 border border-gray-700/50 rounded-xl p-4 hover:border-lime-500/30 transition-all"
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="min-w-0">
          <p className="font-medium text-white truncate text-sm">{track.title}</p>
          <p className="text-gray-400 text-xs truncate">{track.artist} {track.year ? `· ${track.year}` : ''}</p>
        </div>
        <div className="flex gap-1.5 shrink-0">
          {track.bpm && (
            <span className="bg-gray-700 text-gray-200 text-xs px-2 py-0.5 rounded font-mono">
              {track.bpm.toFixed(0)} BPM
            </span>
          )}
          <CamelotBadge cam={track.camelot} note={track.camelot_note} />
        </div>
      </div>

      <div className="space-y-1 mb-3">
        <EnergyBar value={track.energy}       label="Energy" />
        <EnergyBar value={track.danceability} label="Dance" />
        <EnergyBar value={track.valence}      label="Valence" />
      </div>

      <div className="flex items-center justify-between">
        <div className="flex flex-wrap gap-1">
          {track.genres.slice(0, 2).map((g) => (
            <span key={g} className="text-xs bg-gray-700/60 text-gray-300 px-1.5 py-0.5 rounded">
              {g}
            </span>
          ))}
        </div>
        {onUse && (
          <button
            onClick={() => onUse(track)}
            className="text-xs text-lime-400 hover:text-lime-300 font-medium transition-colors"
          >
            Use as ref →
          </button>
        )}
      </div>
    </motion.div>
  );
}

// ── Reference Finder Tab ──────────────────────────────────────────────────────
function RefFinderTab({ onUse }: { onUse?: (t: Track) => void }) {
  const [genre, setGenre]   = useState('');
  const [bpm, setBpm]       = useState('');
  const [camelot, setCamelot] = useState('');
  const [mood, setMood]     = useState('');
  const [energy, setEnergy] = useState('');
  const [results, setResults] = useState<Track[]>([]);
  const [loading, setLoading] = useState(false);

  const search = useCallback(async () => {
    setLoading(true);
    try {
      const p = new URLSearchParams({ action: 'ref', limit: '16' });
      if (genre)   p.set('genre', genre);
      if (bpm)     p.set('bpm', bpm);
      if (camelot) p.set('camelot', camelot.toUpperCase());
      if (mood && mood !== 'neutral') p.set('mood', mood);
      if (energy)  p.set('energy', energy);

      const r = await fetch(`/api/music/intelligence?${p}`);
      const data = await r.json();
      setResults(data.tracks ?? []);
      if (!data.tracks?.length) toast.info('Nenhuma track encontrada. Tente ampliar os filtros.');
    } catch {
      toast.error('Erro ao buscar referências');
    } finally {
      setLoading(false);
    }
  }, [genre, bpm, camelot, mood, energy]);

  return (
    <div className="space-y-5">
      {/* Filters */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        <div>
          <label className="text-xs text-gray-400 mb-1 block">Gênero</label>
          <select
            value={genre}
            onChange={(e) => setGenre(e.target.value)}
            className="w-full bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-sm text-white focus:border-lime-500 focus:outline-none"
          >
            <option value="">Todos</option>
            {ELECTRONIC_GENRES.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
        </div>

        <div>
          <label className="text-xs text-gray-400 mb-1 block">BPM alvo</label>
          <input
            type="number"
            value={bpm}
            onChange={(e) => setBpm(e.target.value)}
            placeholder="126"
            className="w-full bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-sm text-white focus:border-lime-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="text-xs text-gray-400 mb-1 block">Camelot</label>
          <input
            value={camelot}
            onChange={(e) => setCamelot(e.target.value)}
            placeholder="11A"
            className="w-full bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-lime-500 focus:outline-none"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {MOOD_OPTIONS.map((m) => (
          <button
            key={m.value}
            onClick={() => setMood(mood === m.value ? '' : m.value)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all border
              ${mood === m.value
                ? 'border-lime-500 bg-lime-500/20 text-lime-300'
                : 'border-gray-600 bg-gray-800 text-gray-400 hover:border-gray-500'}`}
          >
            {m.label}
          </button>
        ))}
        <div className="w-px bg-gray-700 mx-1" />
        {ENERGY_OPTIONS.map((e) => (
          <button
            key={e.value}
            onClick={() => setEnergy(energy === e.value ? '' : e.value)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all border
              ${energy === e.value
                ? 'border-lime-500 bg-lime-500/20 text-lime-300'
                : 'border-gray-600 bg-gray-800 text-gray-400 hover:border-gray-500'}`}
          >
            {e.label}
          </button>
        ))}
      </div>

      <button
        onClick={search}
        disabled={loading}
        className="w-full bg-lime-500 hover:bg-lime-400 disabled:opacity-50 text-black font-semibold py-2.5 rounded-xl transition-colors flex items-center justify-center gap-2"
      >
        {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
        {loading ? 'Buscando...' : 'Buscar Referências'}
      </button>

      <AnimatePresence>
        {results.length > 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <p className="text-xs text-gray-400 mb-3">{results.length} referências encontradas (43k tracks)</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {results.map((t) => <TrackCard key={t.id} track={t} onUse={onUse} />)}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Similar-To Tab ────────────────────────────────────────────────────────────
function SimilarTab() {
  const [query, setQuery]   = useState('');
  const [genre, setGenre]   = useState('');
  const [ref, setRef]       = useState<Track | null>(null);
  const [results, setResults] = useState<Track[]>([]);
  const [loading, setLoading] = useState(false);

  const search = useCallback(async () => {
    if (!query.trim()) return;
    setLoading(true);
    try {
      const p = new URLSearchParams({ action: 'similar', title: query, limit: '16' });
      if (genre) p.set('genre', genre);
      const r = await fetch(`/api/music/intelligence?${p}`);
      const data = await r.json();
      setRef(data.reference ?? null);
      setResults(data.similar ?? []);
      if (!data.reference) toast.info('Track não encontrada no banco.');
    } catch {
      toast.error('Erro na busca');
    } finally {
      setLoading(false);
    }
  }, [query, genre]);

  return (
    <div className="space-y-5">
      <div className="flex gap-3">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && search()}
          placeholder="Nome da track (ex: Levels, Children...)"
          className="flex-1 bg-gray-800 border border-gray-600 rounded-xl px-4 py-2.5 text-sm text-white focus:border-lime-500 focus:outline-none"
        />
        <button
          onClick={search}
          disabled={loading || !query.trim()}
          className="bg-lime-500 hover:bg-lime-400 disabled:opacity-50 text-black px-4 rounded-xl font-semibold transition-colors"
        >
          {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
        </button>
      </div>

      {ref && (
        <div className="bg-lime-500/10 border border-lime-500/30 rounded-xl p-4">
          <p className="text-xs text-lime-400 mb-2 font-medium">Referência encontrada</p>
          <TrackCard track={ref} />
        </div>
      )}

      {results.length > 0 && (
        <div>
          <p className="text-xs text-gray-400 mb-3">
            {results.length} tracks similares — ★ = mesma key · ◆ = vizinha Camelot
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {results.map((t) => (
              <div key={t.id} className="relative">
                <TrackCard track={t} />
                {t.camelot === ref?.camelot && (
                  <span className="absolute top-3 right-3 text-lime-400 text-sm">★</span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Genre Stats Tab ───────────────────────────────────────────────────────────
function StatsTab() {
  const [genre, setGenre]   = useState('Progressive House');
  const [stats, setStats]   = useState<GenreStats | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async (g: string) => {
    if (!g) return;
    setLoading(true);
    try {
      const r = await fetch(`/api/music/intelligence?action=stats&genre=${encodeURIComponent(g)}`);
      const data = await r.json();
      setStats(data.error ? null : data);
      if (data.error) toast.info('Gênero não encontrado.');
    } catch {
      toast.error('Erro ao buscar stats');
    } finally {
      setLoading(false);
    }
  }, []);

  return (
    <div className="space-y-5">
      <div className="flex gap-3">
        <select
          value={genre}
          onChange={(e) => setGenre(e.target.value)}
          className="flex-1 bg-gray-800 border border-gray-600 rounded-xl px-4 py-2.5 text-sm text-white focus:border-lime-500 focus:outline-none"
        >
          {ELECTRONIC_GENRES.map((g) => <option key={g}>{g}</option>)}
        </select>
        <button
          onClick={() => load(genre)}
          disabled={loading}
          className="bg-lime-500 hover:bg-lime-400 disabled:opacity-50 text-black px-4 rounded-xl font-semibold transition-colors"
        >
          {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <TrendingUp className="w-4 h-4" />}
        </button>
      </div>

      {stats && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: 'Tracks', value: stats.count.toLocaleString() },
              { label: 'BPM médio', value: stats.bpm_avg.toFixed(1) },
              { label: 'Energy', value: (stats.energy_avg * 100).toFixed(0) + '%' },
              { label: 'Mode', value: `${stats.major_pct}% Maior` },
            ].map(({ label, value }) => (
              <div key={label} className="bg-gray-800/60 border border-gray-700/50 rounded-xl p-4 text-center">
                <p className="text-2xl font-bold text-white">{value}</p>
                <p className="text-xs text-gray-400 mt-1">{label}</p>
              </div>
            ))}
          </div>

          <div className="bg-gray-800/60 border border-gray-700/50 rounded-xl p-4">
            <p className="text-xs text-gray-400 mb-3">BPM Range</p>
            <div className="flex items-center gap-3">
              <span className="text-sm text-gray-300 font-mono">{stats.bpm_min.toFixed(0)}</span>
              <div className="flex-1 h-2 bg-gray-700 rounded-full relative">
                <div
                  className="absolute h-3 w-3 bg-lime-400 rounded-full -top-0.5 shadow-glow"
                  style={{ left: `${((stats.bpm_avg - stats.bpm_min) / (stats.bpm_max - stats.bpm_min)) * 100}%` }}
                />
              </div>
              <span className="text-sm text-gray-300 font-mono">{stats.bpm_max.toFixed(0)}</span>
            </div>
            <p className="text-xs text-center text-lime-400 mt-1">média: {stats.bpm_avg.toFixed(1)}</p>
          </div>

          <div className="bg-gray-800/60 border border-gray-700/50 rounded-xl p-4">
            <p className="text-xs text-gray-400 mb-3">Top Camelot Keys</p>
            <div className="space-y-2">
              {stats.top_camelot.map(({ cam, note, count }) => (
                <div key={cam} className="flex items-center gap-3">
                  <CamelotBadge cam={cam} note={note} />
                  <div className="flex-1 h-1.5 bg-gray-700 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-lime-400/70 rounded-full"
                      style={{ width: `${(count / stats.top_camelot[0].count) * 100}%` }}
                    />
                  </div>
                  <span className="text-xs text-gray-400">{count}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'Energy', value: stats.energy_avg },
              { label: 'Danceability', value: stats.danceability_avg },
              { label: 'Valence', value: stats.valence_avg },
            ].map(({ label, value }) => (
              <div key={label} className="bg-gray-800/60 border border-gray-700/50 rounded-xl p-3 text-center">
                <div className="relative w-12 h-12 mx-auto mb-2">
                  <svg className="transform -rotate-90 w-12 h-12">
                    <circle cx="24" cy="24" r="20" fill="none" stroke="#374151" strokeWidth="4" />
                    <circle
                      cx="24" cy="24" r="20" fill="none" stroke="#a3e635" strokeWidth="4"
                      strokeDasharray={`${value * 125.6} 125.6`}
                      strokeLinecap="round"
                    />
                  </svg>
                  <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-white">
                    {(value * 100).toFixed(0)}
                  </span>
                </div>
                <p className="text-xs text-gray-400">{label}</p>
              </div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────
const TABS = [
  { id: 'ref',    label: 'Reference Finder', icon: Search },
  { id: 'similar',label: 'Similar To',       icon: Music },
  { id: 'stats',  label: 'Genre Stats',      icon: TrendingUp },
];

export function ReferenceFinder({
  onUseAsReference,
}: {
  onUseAsReference?: (track: { bpm: number; camelot: string; genre: string }) => void;
}) {
  const [tab, setTab] = useState('ref');

  const handleUse = useCallback((track: Track) => {
    if (onUseAsReference && track.bpm && track.camelot) {
      onUseAsReference({
        bpm: track.bpm,
        camelot: track.camelot,
        genre: track.genres[0] ?? '',
      });
      toast.success(`Usando ${track.title} como referência`);
    }
  }, [onUseAsReference]);

  return (
    <div className="bg-gray-900/60 border border-gray-700/50 rounded-2xl overflow-hidden">
      {/* Header */}
      <div className="border-b border-gray-700/50 px-5 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Disc className="w-5 h-5 text-lime-400" />
          <span className="font-semibold text-white">Music Intelligence</span>
          <span className="text-xs bg-lime-500/20 text-lime-400 px-2 py-0.5 rounded-full">43k tracks</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-700/50">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`flex-1 flex items-center justify-center gap-1.5 py-3 text-sm font-medium transition-colors
              ${tab === id
                ? 'text-lime-400 border-b-2 border-lime-400 bg-lime-400/5'
                : 'text-gray-400 hover:text-gray-300'}`}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="p-5">
        {tab === 'ref'     && <RefFinderTab onUse={handleUse} />}
        {tab === 'similar' && <SimilarTab />}
        {tab === 'stats'   && <StatsTab />}
      </div>
    </div>
  );
}
