'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, RefreshCw, ArrowLeft, Play, Pause, Download, Music, AlertCircle, CheckCircle2, Server } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';

const KIE_MODELS = [
  { id: 'V5_5', label: 'Suno v5.5', desc: 'Mais recente' },
  { id: 'V5',   label: 'Suno v5',   desc: 'Estável' },
  { id: 'V4_5', label: 'Suno v4.5', desc: 'Padrão' },
  { id: 'V4',   label: 'Suno v4',   desc: 'Clássico' },
];

const STYLE_TAGS = [
  'melodic techno','progressive house','deep house','trance',
  'lo-fi hip hop','trap','drill','pop',
  'indie rock','cinematic','jazz','acoustic',
  'dark','uplifting','melancholic','energetic','120 bpm','128 bpm',
];

type Track = {
  id?: string; title?: string;
  audio_url?: string; audioUrl?: string;
  image_url?: string; lyric?: string; status?: string;
};

const IS_LOCAL = typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

// ── Track card ────────────────────────────────────────────────────────────────
function TrackCard({ track }: { track: Track }) {
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const url = track.audio_url ?? track.audioUrl ?? '';
  if (!url) return null;

  const toggle = () => {
    const a = ref.current;
    if (!a) return;
    playing ? (a.pause(), setPlaying(false)) : (a.play(), setPlaying(true));
  };

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
      className="bg-gray-800/60 border border-gray-700/50 rounded-xl p-4">
      <audio ref={ref} src={url}
        onTimeUpdate={() => { const a = ref.current; if (a?.duration) setProgress(a.currentTime / a.duration * 100); }}
        onEnded={() => { setPlaying(false); setProgress(0); }} />

      {track.title && <p className="text-sm font-semibold text-white mb-3 truncate">{track.title}</p>}
      <div className="flex items-center gap-3 mb-2">
        <button onClick={toggle}
          className="w-10 h-10 rounded-full bg-lime-400 text-black flex items-center justify-center hover:bg-lime-300 transition-colors shrink-0">
          {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
        </button>
        <div className="flex-1 h-1.5 bg-gray-700 rounded-full overflow-hidden">
          <div className="h-full bg-lime-400 rounded-full transition-all" style={{ width: `${progress}%` }} />
        </div>
        <a href={url} download target="_blank" rel="noreferrer"
          className="p-1.5 text-gray-400 hover:text-lime-400 transition-colors">
          <Download className="w-4 h-4" />
        </a>
      </div>
      {track.lyric && (
        <details className="mt-2">
          <summary className="text-xs text-gray-500 cursor-pointer hover:text-gray-300">📄 Ver letra</summary>
          <pre className="text-xs text-gray-400 mt-2 whitespace-pre-wrap leading-relaxed max-h-40 overflow-y-auto">{track.lyric}</pre>
        </details>
      )}
    </motion.div>
  );
}

// ── Status indicator ──────────────────────────────────────────────────────────
function StatusBadge({ mode }: { mode: string }) {
  return (
    <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium
      ${mode === 'self-hosted' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-yellow-500/20 text-yellow-400'}`}>
      <Server className="w-3 h-3" />
      {mode === 'self-hosted' ? 'Self-hosted (polling ativo)' : 'KIE.ai (webhook)'}
    </span>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function SunoMusicPage() {
  const [mode, setMode]           = useState<'custom' | 'simple'>('custom');
  const [model, setModel]         = useState('V5');
  const [prompt, setPrompt]       = useState('');
  const [style, setStyle]         = useState('');
  const [title, setTitle]         = useState('');
  const [instrumental, setInstrumental] = useState(false);
  const [loading, setLoading]     = useState(false);
  const [taskId, setTaskId]       = useState<string | null>(null);
  const [backendMode, setBackendMode] = useState<string>('kie');
  const [polling, setPolling]     = useState(false);
  const [pollCount, setPollCount] = useState(0);
  const [tracks, setTracks]       = useState<Track[]>([]);
  const pollRef = useRef<NodeJS.Timeout | null>(null);

  const stopPolling = useCallback(() => {
    if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
    setPolling(false);
  }, []);

  const startPolling = useCallback((tid: string) => {
    setPolling(true);
    setPollCount(0);
    let count = 0;
    pollRef.current = setInterval(async () => {
      count++;
      setPollCount(count);
      try {
        const r = await fetch(`/api/suno/status?taskId=${encodeURIComponent(tid)}`);
        const data = await r.json();
        if (data.status === 'complete' && data.tracks?.length) {
          stopPolling();
          setTracks(data.tracks);
          toast.success(`${data.tracks.length} música(s) gerada(s)! 🎵`);
        } else if (count > 40) { // ~2 min timeout
          stopPolling();
          toast.error('Timeout — verifique o KIE dashboard ou tente novamente');
        }
      } catch {}
    }, 3000);
  }, [stopPolling]);

  useEffect(() => () => stopPolling(), [stopPolling]);

  const generate = async () => {
    if (!prompt.trim()) { toast.error('Digite um prompt'); return; }
    if (mode === 'custom' && !style.trim()) { toast.error('Digite o estilo musical'); return; }

    setLoading(true); setTracks([]); setTaskId(null); setPolling(false);
    try {
      const r = await fetch('/api/suno/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, style, title: title || prompt.substring(0, 40), instrumental, customMode: mode === 'custom', model }),
      });
      const data = await r.json();
      if (!data.ok) throw new Error(data.error ?? 'Erro ao gerar');

      setTaskId(data.taskId);
      setBackendMode(data.mode ?? 'kie');

      if (data.mode === 'self-hosted') {
        toast.info('Gerando via self-hosted — polling ativo a cada 3s...');
        startPolling(data.taskId);
      } else if (IS_LOCAL) {
        toast.info('KIE modo local — webhook não chega automaticamente.\nPole manualmente ou veja kie.ai/pt/logs', { duration: 6000 });
        startPolling(data.taskId); // tenta mesmo assim
      } else {
        toast.info('Aguardando callback KIE (~30–60s)...');
        startPolling(data.taskId);
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Erro');
    } finally {
      setLoading(false);
    }
  };

  const insertTag = (tag: string) => setStyle(s => s ? `${s}, ${tag}` : tag);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-gray-950 text-white pb-20">
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-80 h-80 bg-lime-400/5 rounded-full blur-3xl" />
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-green-400/5 rounded-full blur-3xl" />
      </div>

      <div className="max-w-3xl mx-auto px-6 py-10 relative z-10">
        {/* Header */}
        <div className="flex items-start justify-between mb-8">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="text-3xl">🎵</span>
              <h1 className="text-2xl md:text-3xl font-bold">
                Suno Music
                <span className="text-lime-400"> AI</span>
              </h1>
            </div>
            <p className="text-sm text-gray-500">
              Músicas completas com vocal + letra · modelos v4 a v5.5
            </p>
          </div>
          <Link href="/" className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-300 transition-colors mt-1">
            <ArrowLeft className="w-3.5 h-3.5" />Home
          </Link>
        </div>

        {/* Backend info */}
        <div className="flex items-center gap-3 mb-6">
          <StatusBadge mode={backendMode} />
          {IS_LOCAL && backendMode === 'kie' && (
            <span className="text-xs text-yellow-500/70 flex items-center gap-1">
              <AlertCircle className="w-3 h-3" />localhost — callback manual
            </span>
          )}
        </div>

        {/* Setup guide self-hosted */}
        <details className="mb-6 bg-gray-900/40 border border-gray-800/60 rounded-xl overflow-hidden">
          <summary className="px-4 py-3 text-xs text-gray-400 cursor-pointer hover:text-gray-200 flex items-center gap-2">
            <Server className="w-3.5 h-3.5 text-emerald-400" />
            Ativar self-hosted (polling nativo, sem webhook, sem créditos KIE)
          </summary>
          <div className="px-4 pb-4 space-y-2 text-xs text-gray-500">
            <p>1. Fork <a href="https://github.com/gcui-art/suno-api" target="_blank" rel="noreferrer" className="text-lime-400 underline">github.com/gcui-art/suno-api</a> e deploy no Vercel</p>
            <p>2. Pegue seu cookie em <a href="https://suno.ai" target="_blank" rel="noreferrer" className="text-lime-400 underline">suno.ai</a> → F12 → Application → Cookies → copie <code className="text-emerald-400">__client_uat</code> e <code className="text-emerald-400">__session</code></p>
            <p>3. No Vercel, configure: <code className="text-white bg-gray-800 px-1 rounded">SUNO_COOKIE=&lt;cookie&gt;</code></p>
            <p>4. No <code className="text-white">.env.local</code> deste projeto:</p>
            <pre className="bg-gray-800 rounded p-2 text-emerald-400 text-xs">
{`SUNO_API_URL=https://seu-deploy.vercel.app
SUNO_COOKIE=<mesmo cookie>
SUNO_MODE=self-hosted`}
            </pre>
            <p className="text-emerald-400/70">✓ Depois disso: polling nativo, sem webhook, sem créditos KIE</p>
          </div>
        </details>

        {/* Mode selector */}
        <div className="flex gap-2 mb-5">
          {(['custom', 'simple'] as const).map(m => (
            <button key={m} onClick={() => setMode(m)}
              className={`px-4 py-2 rounded-xl text-sm font-medium border transition-all
                ${mode === m ? 'bg-lime-500/20 border-lime-500/40 text-lime-400' : 'border-gray-700/60 bg-gray-800/40 text-gray-400 hover:border-gray-600'}`}>
              {m === 'custom' ? '🎨 Custom (estilo + estrutura)' : '⚡ Simples (prompt direto)'}
            </button>
          ))}
        </div>

        {/* Model selector */}
        <div className="mb-4">
          <label className="text-xs text-gray-400 mb-2 block">Modelo (KIE) / Chirp v4.5 (self-hosted)</label>
          <div className="grid grid-cols-4 gap-2">
            {KIE_MODELS.map(m => (
              <button key={m.id} onClick={() => setModel(m.id)}
                className={`px-3 py-2 rounded-xl text-xs font-medium border transition-all
                  ${model === m.id ? 'bg-lime-500/20 border-lime-500/40 text-lime-400' : 'border-gray-700/60 bg-gray-800/40 text-gray-400 hover:border-gray-600'}`}>
                <p>{m.label}</p>
                <p className="text-gray-600 font-normal">{m.desc}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Prompt */}
        <div className="mb-4">
          <label className="text-xs text-gray-400 mb-2 block">
            {mode === 'custom' ? 'Letra (use [verse] [chorus] [bridge] [outro])' : 'Descreva a música'}
          </label>
          <textarea value={prompt} onChange={e => setPrompt(e.target.value)}
            placeholder={mode === 'custom'
              ? '[verse]\nNa cidade que dorme\nEntre luzes e sombras...\n\n[chorus]\nEu sou o som que ecoa...'
              : 'Ex: atmospheric melodic techno, 128 BPM, hypnotic synths, dark and driving'}
            rows={6}
            className="w-full bg-gray-800/60 border border-gray-700/60 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-lime-400/60 resize-none font-mono" />
        </div>

        {mode === 'custom' && (
          <div className="space-y-4 mb-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-gray-400 mb-2 block">Estilo Musical</label>
                <input value={style} onChange={e => setStyle(e.target.value)}
                  placeholder="melodic techno, dark, atmospheric"
                  className="w-full bg-gray-800/60 border border-gray-700/60 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-lime-400/60" />
              </div>
              <div>
                <label className="text-xs text-gray-400 mb-2 block">Título</label>
                <input value={title} onChange={e => setTitle(e.target.value)}
                  placeholder="Ex: Neon Shadows"
                  className="w-full bg-gray-800/60 border border-gray-700/60 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-lime-400/60" />
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {STYLE_TAGS.map(tag => (
                <button key={tag} onClick={() => insertTag(tag)}
                  className="text-xs px-2.5 py-1 rounded-lg bg-gray-800/60 border border-gray-700/40 text-gray-500 hover:text-lime-400 hover:border-lime-500/40 transition-all">
                  {tag}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Instrumental toggle */}
        <label className="flex items-center gap-3 mb-6 cursor-pointer">
          <div onClick={() => setInstrumental(!instrumental)}
            className={`w-10 h-5 rounded-full transition-colors relative ${instrumental ? 'bg-lime-500' : 'bg-gray-700'}`}>
            <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all ${instrumental ? 'left-5' : 'left-0.5'}`} />
          </div>
          <span className="text-sm text-gray-400 flex items-center gap-1.5">
            <Music className="w-3.5 h-3.5" />Instrumental (sem vocal)
          </span>
        </label>

        {/* Generate button */}
        <motion.button onClick={generate} disabled={loading || polling}
          whileHover={!loading && !polling ? { scale: 1.02 } : {}}
          whileTap={!loading && !polling ? { scale: 0.98 } : {}}
          className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl font-semibold transition-all mb-6
            ${loading || polling
              ? 'bg-gray-700/50 text-gray-500 cursor-not-allowed'
              : 'bg-lime-400 text-black hover:bg-lime-300 shadow-[0_0_20px_rgba(163,230,53,0.3)]'}`}>
          {loading
            ? <><RefreshCw className="w-4 h-4 animate-spin" />Enviando...</>
            : polling
            ? <><RefreshCw className="w-4 h-4 animate-spin" />Aguardando... ({pollCount * 3}s)</>
            : <><Sparkles className="w-4 h-4" />Gerar Música</>}
        </motion.button>

        {/* Task info */}
        <AnimatePresence>
          {taskId && tracks.length === 0 && (
            <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="bg-gray-900/40 border border-gray-800/40 rounded-xl p-4 mb-6 text-xs space-y-2">
              <div className="flex items-center gap-2">
                {polling
                  ? <RefreshCw className="w-3.5 h-3.5 text-lime-400 animate-spin" />
                  : <CheckCircle2 className="w-3.5 h-3.5 text-gray-600" />}
                <span className="text-gray-400">Task ID:</span>
                <span className="font-mono text-lime-400 truncate">{taskId}</span>
              </div>
              {IS_LOCAL && backendMode === 'kie' && (
                <a href="https://kie.ai/pt/logs" target="_blank" rel="noreferrer"
                  className="inline-flex items-center gap-1 text-yellow-400 hover:text-yellow-300 underline">
                  Ver resultado em kie.ai/pt/logs →
                </a>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Tracks */}
        <AnimatePresence>
          {tracks.length > 0 && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
              <p className="text-xs text-gray-400 flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-lime-400" />
                {tracks.length} música(s) gerada(s)
              </p>
              {tracks.map((t, i) => <TrackCard key={t.id ?? i} track={t} />)}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
