'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mic, Music2, Volume2, Play, Pause, Download, CheckCircle2,
  RefreshCw, ChevronDown, ChevronUp, Plus, Trash2,
  ArrowLeft, Wand2, Clapperboard, Layers, X, Library,
  Search, Film, Filter,
} from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';

// ── Types ──────────────────────────────────────────────────────────────────────
type ComposerScene = {
  id: string;
  number: number;
  location: string;
  duration: number;
  mood: string;
  narrator_text: string;
  sfx_prompt: string;
  music_prompt: string;
  voice_id: string;
};

type AudioState = { url: string | null; loading: boolean; error: string | null };
type SceneAudio = { tts: AudioState; sfx: AudioState };

type Screenplay = {
  title: string;
  platform: string;
  genre: string;
  chars: number;
  local_path: string;
  scraped_at: string;
};

// ── Constants ──────────────────────────────────────────────────────────────────
const VOICES = [
  { id: 'pNInz6obpgDQGcFmaJgB', label: 'Adam — Masculino grave' },
  { id: 'EXAVITQu4vr4xnSDxMaL', label: 'Bella — Feminino suave' },
  { id: 'TX3LPaxmHKxFdv7VOQHJ', label: 'Liam — Masculino jovem' },
  { id: 'XB0fDUnXU5powFXDhCwa', label: 'Charlotte — Feminino energia' },
];

const EMPTY_AUDIO: AudioState = { url: null, loading: false, error: null };

// ── Library Panel ─────────────────────────────────────────────────────────────
function LibraryPanel({ onSelect }: { onSelect: (text: string, title: string) => void }) {
  const [screenplays, setScreenplays] = useState<Screenplay[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingText, setLoadingText] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [genre, setGenre] = useState('');
  const [platform, setPlatform] = useState('');
  const [empty, setEmpty] = useState(false);

  const fetchList = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q)        params.set('q', q);
      if (genre)    params.set('genre', genre);
      if (platform) params.set('platform', platform);
      const r = await fetch(`/api/video-composer/library?${params}`);
      const data = await r.json();
      setScreenplays(data.screenplays ?? []);
      setEmpty(data.total === 0 && !q && !genre && !platform);
    } catch {
      setScreenplays([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchList(); }, []);

  const handleLoad = async (sp: Screenplay) => {
    setLoadingText(sp.title);
    try {
      const r = await fetch(`/api/video-composer/library?path=${encodeURIComponent(sp.local_path)}`);
      if (!r.ok) throw new Error('Arquivo não encontrado');
      const text = await r.text();
      onSelect(text, sp.title);
    } catch (e) {
      toast.error(`Erro ao carregar "${sp.title}"`);
    } finally {
      setLoadingText(null);
    }
  };

  const PLATFORM_COLORS: Record<string, string> = {
    imsdb: 'bg-blue-500/20 text-blue-400 border-blue-500/40',
    simplyscripts: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40',
    dailyscript: 'bg-orange-500/20 text-orange-400 border-orange-500/40',
    custom: 'bg-gray-500/20 text-gray-400 border-gray-500/40',
  };

  return (
    <div className="space-y-3">
      {/* Filters */}
      <div className="flex gap-2 flex-wrap">
        <div className="relative flex-1 min-w-[140px]">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-600" />
          <input value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => e.key === 'Enter' && fetchList()}
            placeholder="Buscar título..."
            className="w-full bg-gray-800 border border-gray-700/60 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-violet-400/60" />
        </div>
        <select value={genre} onChange={e => { setGenre(e.target.value); setTimeout(fetchList, 50); }}
          className="bg-gray-800 border border-gray-700/60 rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none focus:border-violet-400/60">
          <option value="">Todos gêneros</option>
          {['Thriller', 'Drama', 'Action', 'Sci-Fi', 'Horror', 'Comedy', 'Crime', 'Romance'].map(g => (
            <option key={g} value={g}>{g}</option>
          ))}
        </select>
        <select value={platform} onChange={e => { setPlatform(e.target.value); setTimeout(fetchList, 50); }}
          className="bg-gray-800 border border-gray-700/60 rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none focus:border-violet-400/60">
          <option value="">Todas fontes</option>
          <option value="imsdb">IMSDb</option>
          <option value="simplyscripts">Simply Scripts</option>
          <option value="dailyscript">Daily Script</option>
          <option value="custom">Custom</option>
        </select>
        <button onClick={fetchList}
          className="px-3 py-1.5 rounded-lg bg-violet-500/20 border border-violet-500/40 text-violet-300 text-xs hover:bg-violet-500/30 transition-all">
          <Filter className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* List */}
      {loading ? (
        <div className="text-center py-8 text-gray-600">
          <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2" />
          <p className="text-xs">Carregando catálogo...</p>
        </div>
      ) : empty ? (
        <div className="text-center py-10 text-gray-600 border border-dashed border-gray-800 rounded-xl">
          <Library className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="text-sm font-medium mb-1">Biblioteca vazia</p>
          <p className="text-xs text-gray-700 max-w-[260px] mx-auto">
            Baixe roteiros via second-brain:
          </p>
          <code className="text-xs text-violet-400 block mt-2 bg-black/30 rounded px-3 py-1.5 mx-auto w-fit">
            brain.bat scrape-screenplays --platform imsdb --limit 20
          </code>
        </div>
      ) : screenplays.length === 0 ? (
        <div className="text-center py-8 text-gray-600">
          <p className="text-xs">Nenhum resultado para os filtros selecionados.</p>
        </div>
      ) : (
        <div className="space-y-1.5 max-h-[400px] overflow-y-auto pr-1">
          {screenplays.map((sp, i) => (
            <motion.div key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-gray-900/60 border border-gray-800/60 hover:border-gray-700/60 group transition-all">
              <Film className="w-3.5 h-3.5 text-gray-600 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm text-white truncate leading-tight">{sp.title}</p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className={`text-[10px] px-1.5 py-0.5 rounded border font-medium ${PLATFORM_COLORS[sp.platform] ?? PLATFORM_COLORS.custom}`}>
                    {sp.platform}
                  </span>
                  {sp.genre && <span className="text-[10px] text-gray-600">{sp.genre}</span>}
                  <span className="text-[10px] text-gray-700">{(sp.chars / 1000).toFixed(0)}K</span>
                </div>
              </div>
              <button
                onClick={() => handleLoad(sp)}
                disabled={loadingText === sp.title}
                className="shrink-0 flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg bg-violet-500/20 border border-violet-500/40 text-violet-300 hover:bg-violet-500/30 disabled:opacity-50 transition-all opacity-0 group-hover:opacity-100">
                {loadingText === sp.title
                  ? <RefreshCw className="w-3 h-3 animate-spin" />
                  : <><Wand2 className="w-3 h-3" />Usar</>}
              </button>
            </motion.div>
          ))}
        </div>
      )}

      {screenplays.length > 0 && (
        <p className="text-[10px] text-gray-700 text-center">{screenplays.length} roteiro(s) · clique "Usar" para carregar no editor</p>
      )}
    </div>
  );
}

// ── Audio Player ───────────────────────────────────────────────────────────────
function AudioPlayer({ url, label, filename }: { url: string; label: string; filename: string }) {
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const toggle = () => {
    if (!audioRef.current) {
      audioRef.current = new Audio(url);
      audioRef.current.onended = () => setPlaying(false);
    }
    if (playing) { audioRef.current.pause(); setPlaying(false); }
    else { audioRef.current.play(); setPlaying(true); }
  };

  useEffect(() => () => { audioRef.current?.pause(); }, []);

  return (
    <div className="flex items-center gap-2 bg-black/30 rounded-lg px-3 py-2">
      <button onClick={toggle}
        className="w-7 h-7 rounded-full bg-lime-400/20 border border-lime-400/40 flex items-center justify-center text-lime-400 hover:bg-lime-400/30 transition-colors shrink-0">
        {playing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
      </button>
      <span className="text-xs text-gray-400 flex-1 min-w-0 truncate">{label}</span>
      <a href={url} download={filename}
        className="p-1 rounded text-gray-600 hover:text-gray-300 transition-colors shrink-0">
        <Download className="w-3.5 h-3.5" />
      </a>
    </div>
  );
}

// ── Scene Card ─────────────────────────────────────────────────────────────────
function SceneCard({
  scene, audio, expanded, onToggle, onChange, onDelete,
  onGenerateTTS, onGenerateSFX,
}: {
  scene: ComposerScene;
  audio: SceneAudio;
  expanded: boolean;
  onToggle: () => void;
  onChange: (s: ComposerScene) => void;
  onDelete: () => void;
  onGenerateTTS: () => void;
  onGenerateSFX: () => void;
}) {
  return (
    <motion.div layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
      className="bg-gray-900/60 border border-gray-800/60 rounded-xl overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-gray-800/40 transition-colors"
        onClick={onToggle}>
        <span className="w-7 h-7 rounded-full bg-gray-800 text-gray-300 text-xs font-bold flex items-center justify-center shrink-0">
          {scene.number}
        </span>
        <span className="text-xs text-gray-500 shrink-0">{scene.duration}s</span>
        <span className="text-xs text-violet-400/80 shrink-0 max-w-[120px] truncate">{scene.location}</span>
        <p className="text-sm text-gray-300 truncate flex-1 min-w-0">
          {scene.narrator_text || scene.sfx_prompt || '—'}
        </p>
        <div className="flex gap-1 shrink-0">
          <span className={`w-2 h-2 rounded-full ${
            audio.tts.url ? 'bg-green-400' : audio.tts.loading ? 'bg-lime-400 animate-pulse' : audio.tts.error ? 'bg-red-500' : 'bg-gray-700'
          }`} title="TTS" />
          <span className={`w-2 h-2 rounded-full ${
            audio.sfx.url ? 'bg-green-400' : audio.sfx.loading ? 'bg-orange-400 animate-pulse' : audio.sfx.error ? 'bg-red-500' : 'bg-gray-700'
          }`} title="SFX" />
        </div>
        {expanded ? <ChevronUp className="w-4 h-4 text-gray-600 shrink-0" /> : <ChevronDown className="w-4 h-4 text-gray-600 shrink-0" />}
      </div>

      {/* Body */}
      <AnimatePresence>
        {expanded && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }} className="overflow-hidden">
            <div className="px-4 pb-4 space-y-3 border-t border-gray-800/60 pt-3">
              {/* Location + duration + mood */}
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">Localização</label>
                  <input value={scene.location} onChange={e => onChange({ ...scene, location: e.target.value })}
                    className="w-full bg-gray-800 border border-gray-700/60 rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none focus:border-violet-400/60" />
                </div>
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">Duração: {scene.duration}s</label>
                  <input type="range" min={3} max={30} step={1} value={scene.duration}
                    onChange={e => onChange({ ...scene, duration: +e.target.value })}
                    className="w-full accent-violet-400 mt-2" />
                </div>
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">Mood</label>
                  <input value={scene.mood} onChange={e => onChange({ ...scene, mood: e.target.value })}
                    className="w-full bg-gray-800 border border-gray-700/60 rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none focus:border-violet-400/60" />
                </div>
              </div>

              {/* TTS */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs text-gray-500">Narração (TTS)</label>
                  <button onClick={onGenerateTTS} disabled={audio.tts.loading || !scene.narrator_text.trim()}
                    className="flex items-center gap-1 text-xs px-2 py-1 rounded-lg bg-violet-500/20 border border-violet-500/40 text-violet-300 hover:bg-violet-500/30 disabled:opacity-40 transition-all">
                    {audio.tts.loading ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Mic className="w-3 h-3" />}
                    {audio.tts.loading ? 'Gerando...' : 'Gerar TTS'}
                  </button>
                </div>
                <textarea value={scene.narrator_text} onChange={e => onChange({ ...scene, narrator_text: e.target.value })}
                  placeholder="Texto narrado sobre esta cena..." rows={2}
                  className="w-full bg-gray-800 border border-gray-700/60 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-violet-400/60 resize-none" />
                {audio.tts.error && <p className="text-xs text-red-400 mt-1">{audio.tts.error}</p>}
                {audio.tts.url && (
                  <div className="mt-1.5">
                    <AudioPlayer url={audio.tts.url} label="Narração" filename={`narr-cena${scene.number}.mp3`} />
                  </div>
                )}
              </div>

              {/* Voice */}
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Voz</label>
                <select value={scene.voice_id} onChange={e => onChange({ ...scene, voice_id: e.target.value })}
                  className="w-full bg-gray-800 border border-gray-700/60 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-violet-400/60">
                  {VOICES.map(v => <option key={v.id} value={v.id}>{v.label}</option>)}
                </select>
              </div>

              {/* SFX */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs text-gray-500">Som ambiente (SFX)</label>
                  <button onClick={onGenerateSFX} disabled={audio.sfx.loading || !scene.sfx_prompt.trim()}
                    className="flex items-center gap-1 text-xs px-2 py-1 rounded-lg bg-orange-500/20 border border-orange-500/40 text-orange-300 hover:bg-orange-500/30 disabled:opacity-40 transition-all">
                    {audio.sfx.loading ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Volume2 className="w-3 h-3" />}
                    {audio.sfx.loading ? 'Gerando...' : 'Gerar SFX'}
                  </button>
                </div>
                <input value={scene.sfx_prompt} onChange={e => onChange({ ...scene, sfx_prompt: e.target.value })}
                  placeholder="rain on glass, distant traffic, crowd ambiance..."
                  className="w-full bg-gray-800 border border-gray-700/60 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-orange-400/60" />
                {audio.sfx.error && <p className="text-xs text-red-400 mt-1">{audio.sfx.error}</p>}
                {audio.sfx.url && (
                  <div className="mt-1.5">
                    <AudioPlayer url={audio.sfx.url} label="SFX" filename={`sfx-cena${scene.number}.mp3`} />
                  </div>
                )}
              </div>

              {/* Music prompt */}
              {scene.music_prompt && (
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">Sugestão musical</label>
                  <p className="text-xs text-gray-400 bg-gray-800/60 rounded-lg px-3 py-2 font-mono leading-relaxed">
                    {scene.music_prompt}
                  </p>
                </div>
              )}

              {/* Delete */}
              <div className="flex justify-end pt-1">
                <button onClick={onDelete}
                  className="p-1.5 rounded-lg bg-red-900/30 text-red-400 hover:bg-red-900/60 transition-colors">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────────────
export default function VideoComposerPage() {
  const [inputTab, setInputTab] = useState<'colar' | 'biblioteca'>('colar');
  const [roteiroText, setRoteiroText] = useState('');
  const [parsing, setParsing] = useState(false);
  const [scenes, setScenes] = useState<ComposerScene[]>([]);
  const [sceneAudios, setSceneAudios] = useState<Record<string, SceneAudio>>({});
  const [expandedScene, setExpandedScene] = useState<string | null>(null);
  const [composingAll, setComposingAll] = useState(false);

  const blobUrls = useRef<string[]>([]);
  useEffect(() => () => { blobUrls.current.forEach(URL.revokeObjectURL); }, []);

  const getAudio = (id: string): SceneAudio =>
    sceneAudios[id] ?? { tts: EMPTY_AUDIO, sfx: EMPTY_AUDIO };

  const setAudioState = useCallback((id: string, type: 'tts' | 'sfx', patch: Partial<AudioState>) =>
    setSceneAudios(prev => ({
      ...prev,
      [id]: {
        ...(prev[id] ?? { tts: EMPTY_AUDIO, sfx: EMPTY_AUDIO }),
        [type]: { ...(prev[id]?.[type] ?? EMPTY_AUDIO), ...patch },
      },
    })), []);

  const handleParse = async () => {
    if (!roteiroText.trim()) { toast.error('Cole o roteiro antes de parsear'); return; }
    setParsing(true);
    try {
      const r = await fetch('/api/video-composer/parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roteiro: roteiroText }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error);
      setScenes(data.scenes);
      setSceneAudios({});
      setExpandedScene(null);
      toast.success(`${data.scenes.length} cenas extraídas`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Erro ao parsear roteiro');
    } finally {
      setParsing(false);
    }
  };

  const composeOne = useCallback(async (scene: ComposerScene, type: 'tts' | 'sfx') => {
    setAudioState(scene.id, type, { loading: true, error: null });
    try {
      const r = await fetch('/api/video-composer/compose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scene, type }),
      });
      if (!r.ok) {
        const err = await r.json();
        throw new Error(err.error ?? `HTTP ${r.status}`);
      }
      const blob = await r.blob();
      const url = URL.createObjectURL(blob);
      blobUrls.current.push(url);
      setAudioState(scene.id, type, { url, loading: false });
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Erro';
      setAudioState(scene.id, type, { loading: false, error: msg });
      toast.error(`Cena ${scene.number} ${type.toUpperCase()}: ${msg}`);
    }
  }, [setAudioState]);

  const handleComposeAll = async () => {
    if (!scenes.length) { toast.error('Nenhuma cena para compor'); return; }
    setComposingAll(true);
    toast.info('Iniciando composição em paralelo...');
    await Promise.all(
      scenes.flatMap(scene => [
        scene.narrator_text.trim() ? composeOne(scene, 'tts') : Promise.resolve(),
        scene.sfx_prompt.trim() ? composeOne(scene, 'sfx') : Promise.resolve(),
      ])
    );
    setComposingAll(false);
    toast.success('Composição concluída!');
  };

  const addManualScene = () => {
    const n = scenes.length + 1;
    const s: ComposerScene = {
      id: `scene-manual-${Date.now()}`,
      number: n, location: `CENA ${n}`, duration: 10, mood: 'cinematic',
      narrator_text: '', sfx_prompt: '', music_prompt: '',
      voice_id: 'pNInz6obpgDQGcFmaJgB',
    };
    setScenes(prev => [...prev, s]);
    setExpandedScene(s.id);
  };

  const updateScene = (id: string, updated: ComposerScene) =>
    setScenes(prev => prev.map(s => s.id === id ? updated : s));

  const deleteScene = (id: string) =>
    setScenes(prev => prev.filter(s => s.id !== id).map((s, i) => ({ ...s, number: i + 1 })));

  const totalLoading = Object.values(sceneAudios)
    .flatMap(a => [a.tts.loading, a.sfx.loading]).filter(Boolean).length;
  const totalComposed = Object.values(sceneAudios).filter(a => a.tts.url || a.sfx.url).length;

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      {/* Ambient */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-20 right-1/4 w-96 h-96 bg-violet-600/5 rounded-full blur-3xl" />
        <div className="absolute bottom-40 left-1/4 w-80 h-80 bg-orange-500/5 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="flex items-start justify-between mb-8">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <Layers className="w-7 h-7 text-violet-400" />
              <h1 className="text-2xl md:text-3xl font-bold">Video Composer</h1>
              <span className="text-xs px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-400 border border-violet-500/30 font-medium">
                ElevenLabs · TTS · SFX
              </span>
            </div>
            <p className="text-sm text-gray-500">
              Cole o roteiro → IA extrai cenas → gera narração + sons ambiente por cena
            </p>
          </div>
          <Link href="/" className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-300 transition-colors mt-1">
            <ArrowLeft className="w-3.5 h-3.5" />Home
          </Link>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-[1fr_360px] gap-6">

          {/* LEFT: Input + Scenes */}
          <div className="space-y-4">

            {/* Roteiro input */}
            <div className="bg-gray-900/60 border border-gray-800/60 rounded-xl overflow-hidden">
              {/* Tab bar */}
              <div className="flex border-b border-gray-800/60">
                <button onClick={() => setInputTab('colar')}
                  className={`flex items-center gap-1.5 px-4 py-3 text-xs font-semibold transition-colors
                    ${inputTab === 'colar' ? 'text-violet-300 border-b-2 border-violet-400 bg-violet-500/5' : 'text-gray-500 hover:text-gray-300'}`}>
                  <Clapperboard className="w-3.5 h-3.5" />Colar Roteiro
                </button>
                <button onClick={() => setInputTab('biblioteca')}
                  className={`flex items-center gap-1.5 px-4 py-3 text-xs font-semibold transition-colors
                    ${inputTab === 'biblioteca' ? 'text-violet-300 border-b-2 border-violet-400 bg-violet-500/5' : 'text-gray-500 hover:text-gray-300'}`}>
                  <Library className="w-3.5 h-3.5" />Biblioteca
                </button>
                <div className="flex-1" />
                {(roteiroText || scenes.length > 0) && (
                  <button onClick={() => { setScenes([]); setSceneAudios({}); setRoteiroText(''); }}
                    className="px-3 text-xs text-gray-600 hover:text-gray-400 flex items-center gap-1 transition-colors">
                    <X className="w-3 h-3" />Limpar
                  </button>
                )}
              </div>

              <div className="p-4 space-y-3">
                <AnimatePresence mode="wait">
                  {inputTab === 'colar' ? (
                    <motion.div key="colar" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-3">
                      <textarea
                        value={roteiroText}
                        onChange={e => setRoteiroText(e.target.value)}
                        placeholder={`Cole o roteiro cinematográfico aqui...\n\nEx:\nCENA 1 — EXT. CIDADE - NOITE\nNarrador: A cidade nunca dorme.\n(Som de chuva, trânsito distante)\n\nCENA 2 — INT. ESCRITÓRIO - DIA\nNarrador: Mas alguns buscam algo mais.`}
                        rows={8}
                        className="w-full bg-gray-800 border border-gray-700/60 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-violet-400/60 resize-none font-mono"
                      />
                      <motion.button
                        onClick={handleParse}
                        disabled={parsing || !roteiroText.trim()}
                        whileHover={!parsing ? { scale: 1.01 } : {}}
                        whileTap={!parsing ? { scale: 0.99 } : {}}
                        className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all
                          ${parsing || !roteiroText.trim()
                            ? 'bg-gray-700/50 text-gray-500 cursor-not-allowed'
                            : 'bg-violet-500/20 border border-violet-500/40 text-violet-300 hover:bg-violet-500/30'}`}
                      >
                        {parsing
                          ? <><RefreshCw className="w-4 h-4 animate-spin" />Parseando...</>
                          : <><Wand2 className="w-4 h-4" />Extrair Cenas com IA</>}
                      </motion.button>
                    </motion.div>
                  ) : (
                    <motion.div key="biblioteca" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                      <LibraryPanel onSelect={(text, title) => {
                        setRoteiroText(text);
                        setInputTab('colar');
                        toast.success(`"${title}" carregado — clique "Extrair Cenas"`);
                      }} />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Scenes header */}
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-gray-300 flex items-center gap-2">
                <Clapperboard className="w-4 h-4 text-violet-400" />
                Cenas ({scenes.length})
                {scenes.length > 0 && (
                  <span className="text-xs text-gray-500">
                    · {scenes.reduce((s, c) => s + c.duration, 0)}s total
                  </span>
                )}
              </h2>
              <button onClick={addManualScene}
                className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-violet-500/20 border border-violet-500/40 text-violet-300 hover:bg-violet-500/30 transition-all">
                <Plus className="w-3.5 h-3.5" />Cena manual
              </button>
            </div>

            {/* Scene list */}
            <div className="space-y-2">
              {scenes.length === 0 ? (
                <div className="text-center py-12 text-gray-600 border border-dashed border-gray-800 rounded-xl">
                  <Layers className="w-10 h-10 mx-auto mb-3 opacity-30" />
                  <p className="text-sm">Cole um roteiro acima ou adicione cenas manualmente</p>
                </div>
              ) : scenes.map(scene => (
                <SceneCard
                  key={scene.id}
                  scene={scene}
                  audio={getAudio(scene.id)}
                  expanded={expandedScene === scene.id}
                  onToggle={() => setExpandedScene(expandedScene === scene.id ? null : scene.id)}
                  onChange={updated => updateScene(scene.id, updated)}
                  onDelete={() => deleteScene(scene.id)}
                  onGenerateTTS={() => composeOne(scene, 'tts')}
                  onGenerateSFX={() => composeOne(scene, 'sfx')}
                />
              ))}
            </div>
          </div>

          {/* RIGHT: Controls + Summary */}
          <div className="space-y-4">

            {/* Compose all */}
            <div className="bg-gray-900/60 border border-gray-800/60 rounded-xl p-4 space-y-3">
              <h3 className="text-sm font-semibold text-gray-300 flex items-center gap-2">
                <Music2 className="w-4 h-4 text-lime-400" />Composição
              </h3>
              <p className="text-xs text-gray-500">
                Gera TTS + SFX para todas as cenas em paralelo via ElevenLabs
              </p>
              <motion.button
                onClick={handleComposeAll}
                disabled={composingAll || !scenes.length || totalLoading > 0}
                whileHover={!composingAll && scenes.length > 0 ? { scale: 1.02 } : {}}
                whileTap={!composingAll && scenes.length > 0 ? { scale: 0.98 } : {}}
                className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl font-semibold text-sm transition-all
                  ${composingAll || !scenes.length || totalLoading > 0
                    ? 'bg-gray-700/50 text-gray-500 cursor-not-allowed'
                    : 'bg-lime-400 text-black hover:bg-lime-300 shadow-[0_0_20px_rgba(163,230,53,0.15)]'}`}
              >
                {totalLoading > 0
                  ? <><RefreshCw className="w-4 h-4 animate-spin" />{totalLoading} em progresso...</>
                  : <><Wand2 className="w-4 h-4" />Compor Todos ({scenes.length} cenas)</>}
              </motion.button>
              {scenes.length > 0 && totalLoading === 0 && (
                <p className="text-xs text-gray-600 text-center">
                  até {scenes.length * 2} requests ElevenLabs · TTS + SFX por cena
                </p>
              )}
            </div>

            {/* Progress */}
            <AnimatePresence>
              {scenes.length > 0 && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                  className="bg-gray-900/60 border border-gray-800/60 rounded-xl p-4 space-y-3">
                  <h3 className="text-sm font-semibold text-gray-300">Progresso</h3>
                  <div className="space-y-1.5">
                    {scenes.map(scene => {
                      const a = getAudio(scene.id);
                      return (
                        <div key={scene.id} className="flex items-center gap-2 text-xs">
                          <span className="text-gray-600 w-16 shrink-0 font-mono">Cena {scene.number}</span>
                          <div className="flex gap-1.5">
                            <span className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium
                              ${a.tts.url ? 'bg-green-900/40 text-green-400'
                                : a.tts.loading ? 'bg-violet-900/40 text-violet-400'
                                : a.tts.error ? 'bg-red-900/40 text-red-400'
                                : 'bg-gray-800 text-gray-600'}`}>
                              <Mic className="w-2.5 h-2.5" />
                              {a.tts.url ? 'ok' : a.tts.loading ? '...' : a.tts.error ? 'err' : 'TTS'}
                            </span>
                            <span className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium
                              ${a.sfx.url ? 'bg-green-900/40 text-green-400'
                                : a.sfx.loading ? 'bg-orange-900/40 text-orange-400'
                                : a.sfx.error ? 'bg-red-900/40 text-red-400'
                                : 'bg-gray-800 text-gray-600'}`}>
                              <Volume2 className="w-2.5 h-2.5" />
                              {a.sfx.url ? 'ok' : a.sfx.loading ? '...' : a.sfx.error ? 'err' : 'SFX'}
                            </span>
                          </div>
                          <span className="text-gray-700 truncate ml-auto max-w-[100px]">{scene.location}</span>
                        </div>
                      );
                    })}
                  </div>
                  {totalComposed > 0 && (
                    <div className="pt-2 border-t border-gray-800/60 flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-green-400" />
                      <p className="text-xs text-gray-500">{totalComposed}/{scenes.length} cenas com áudio</p>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Tips */}
            <div className="bg-gray-900/40 border border-gray-800/40 rounded-xl p-4 space-y-2">
              <p className="text-xs text-gray-500 font-medium uppercase tracking-wider">Como usar</p>
              <ul className="text-xs text-gray-600 space-y-1.5">
                <li className="flex gap-2"><span className="text-violet-500 shrink-0">1.</span>Cole o roteiro cinematográfico</li>
                <li className="flex gap-2"><span className="text-violet-500 shrink-0">2.</span>GPT-4o-mini extrai cenas com SFX e prompts</li>
                <li className="flex gap-2"><span className="text-violet-500 shrink-0">3.</span>Revise narração, SFX e voz por cena</li>
                <li className="flex gap-2"><span className="text-violet-500 shrink-0">4.</span>Clique "Compor Todos" para gerar em paralelo</li>
                <li className="flex gap-2"><span className="text-violet-500 shrink-0">5.</span>Baixe os áudios e use no seu editor de vídeo</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
