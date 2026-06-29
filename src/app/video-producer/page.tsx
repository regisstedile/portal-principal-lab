'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Film, Sparkles, RefreshCw, ChevronDown, ChevronUp, Plus, Trash2,
  Play, Download, CheckCircle2, AlertCircle, Clock, Clapperboard,
  Mic, Music2, Scissors, ArrowLeft, GripVertical, Eye, EyeOff,
} from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';

// ── Types ────────────────────────────────────────────────────────────────────
type TipoCena = 'abertura' | 'desenvolvimento' | 'climax' | 'pack_shot' | 'encerramento';
type FormatoId = 'comercial' | 'short' | 'filme' | 'produto';

interface Cena {
  numero: number;
  duracao_segundos: number;
  descricao: string;
  narracao: string;
  prompt_visual: string;
  tipo_cena: TipoCena;
}

interface Roteiro {
  titulo: string;
  ikr: string;
  genero_musical: string;
  mood_geral: string;
  cenas: Cena[];
  pack_shot?: { descricao: string; texto_cta: string };
}

interface Briefing {
  produto: string;
  mensagem_chave: string;
  publico: string;
  tom: string;
  idioma: string;
}

interface PipelineStatus {
  fase: number;
  fase_nome: string;
  progresso: number;
  cenas: { numero: number; status: 'pending' | 'processing' | 'ok' | 'failed' }[];
  log: string[];
  finalizado: boolean;
  video_path: string | null;
  video_url?: string;
  erro: string | null;
}

// ── Constants ────────────────────────────────────────────────────────────────
const FORMATOS: Record<FormatoId, { label: string; icon: string; duracao: number; cenas: number; ratio: string; desc: string; resolution: string }> = {
  comercial: { label: 'Comercial',  icon: '📺', duracao: 30, cenas: 5,  ratio: '16:9', desc: '30s · 5 cenas · 16:9',       resolution: '720p'  },
  short:     { label: 'Short',      icon: '📱', duracao: 45, cenas: 6,  ratio: '9:16', desc: '45s · 6 cenas · Vertical',   resolution: '720p'  },
  filme:     { label: 'Mini-Filme', icon: '🎬', duracao: 90, cenas: 10, ratio: '16:9', desc: '90s · 10 cenas · 1080p',     resolution: '1080p' },
  produto:   { label: 'Produto',    icon: '📦', duracao: 20, cenas: 4,  ratio: '16:9', desc: '20s · 4 cenas · Demo',       resolution: '720p'  },
};

const TIPO_CENA_COLORS: Record<TipoCena, string> = {
  abertura:      'bg-blue-500/20 text-blue-400 border-blue-500/40',
  desenvolvimento:'bg-purple-500/20 text-purple-400 border-purple-500/40',
  climax:        'bg-orange-500/20 text-orange-400 border-orange-500/40',
  pack_shot:     'bg-green-500/20 text-green-400 border-green-500/40',
  encerramento:  'bg-gray-500/20 text-gray-400 border-gray-500/40',
};

const PIPELINE_FASES = [
  { n: 2, icon: Sparkles,    label: 'Roteiro IA' },
  { n: 3, icon: Clapperboard,label: 'Cenas Seedance' },
  { n: 4, icon: Mic,         label: 'Narração TTS' },
  { n: 5, icon: Music2,      label: 'Trilha YuE' },
  { n: 6, icon: Scissors,    label: 'Montagem' },
];

const MOOD_TAGS = ['inspirador', 'tenso', 'alegre', 'melancólico', 'épico', 'íntimo', 'urgente', 'sereno'];
const TOM_TAGS  = ['profissional', 'cinematic', 'emocional', 'minimalista', 'dinâmico', 'luxury', 'tech', 'humano'];

// ── Scene Card ────────────────────────────────────────────────────────────────
function SceneCard({
  cena, index, total, expanded, onToggle, onChange, onDelete, onMoveUp, onMoveDown,
  pipelineStatus,
}: {
  cena: Cena; index: number; total: number; expanded: boolean;
  onToggle: () => void; onChange: (c: Cena) => void; onDelete: () => void;
  onMoveUp: () => void; onMoveDown: () => void;
  pipelineStatus?: PipelineStatus['cenas'][0];
}) {
  const statusIcon = pipelineStatus
    ? pipelineStatus.status === 'ok'         ? <CheckCircle2 className="w-4 h-4 text-green-400" />
    : pipelineStatus.status === 'processing' ? <RefreshCw className="w-4 h-4 text-lime-400 animate-spin" />
    : pipelineStatus.status === 'failed'     ? <AlertCircle className="w-4 h-4 text-red-400" />
    : <Clock className="w-4 h-4 text-gray-600" />
    : null;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gray-900/60 border border-gray-800/60 rounded-xl overflow-hidden"
    >
      {/* Header */}
      <div
        className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-gray-800/40 transition-colors"
        onClick={onToggle}
      >
        <GripVertical className="w-4 h-4 text-gray-700 shrink-0" />
        <span className="w-7 h-7 rounded-full bg-gray-800 text-gray-300 text-xs font-bold flex items-center justify-center shrink-0">
          {cena.numero}
        </span>
        <span className={`text-xs px-2 py-0.5 rounded-full border font-medium shrink-0 ${TIPO_CENA_COLORS[cena.tipo_cena]}`}>
          {cena.tipo_cena}
        </span>
        <span className="text-xs text-gray-500 shrink-0">{cena.duracao_segundos}s</span>
        <p className="text-sm text-gray-300 truncate flex-1 min-w-0">{cena.descricao || cena.narracao || '—'}</p>
        {statusIcon}
        {expanded ? <ChevronUp className="w-4 h-4 text-gray-600 shrink-0" /> : <ChevronDown className="w-4 h-4 text-gray-600 shrink-0" />}
      </div>

      {/* Body */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 space-y-3 border-t border-gray-800/60">
              {/* Row 1: tipo + duração */}
              <div className="grid grid-cols-2 gap-3 pt-3">
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">Tipo de cena</label>
                  <select
                    value={cena.tipo_cena}
                    onChange={e => onChange({ ...cena, tipo_cena: e.target.value as TipoCena })}
                    className="w-full bg-gray-800 border border-gray-700/60 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-lime-400/60"
                  >
                    {(['abertura','desenvolvimento','climax','pack_shot','encerramento'] as TipoCena[]).map(t => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">Duração: {cena.duracao_segundos}s</label>
                  <input
                    type="range" min={3} max={15} step={1}
                    value={cena.duracao_segundos}
                    onChange={e => onChange({ ...cena, duracao_segundos: +e.target.value })}
                    className="w-full accent-lime-400 mt-2"
                  />
                </div>
              </div>

              {/* Descrição */}
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Descrição visual</label>
                <input
                  value={cena.descricao}
                  onChange={e => onChange({ ...cena, descricao: e.target.value })}
                  placeholder="O que acontece visualmente nesta cena..."
                  className="w-full bg-gray-800 border border-gray-700/60 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-lime-400/60"
                />
              </div>

              {/* Narração */}
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Narração (voice over)</label>
                <textarea
                  value={cena.narracao}
                  onChange={e => onChange({ ...cena, narracao: e.target.value })}
                  placeholder="Texto falado sobre esta cena (max 2 frases)..."
                  rows={2}
                  className="w-full bg-gray-800 border border-gray-700/60 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-lime-400/60 resize-none"
                />
              </div>

              {/* Prompt Visual */}
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Prompt visual (Seedance)</label>
                <textarea
                  value={cena.prompt_visual}
                  onChange={e => onChange({ ...cena, prompt_visual: e.target.value })}
                  placeholder="Cinematic description in English: camera angle, lighting, mood, 4K..."
                  rows={3}
                  className="w-full bg-gray-800 border border-gray-700/60 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-lime-400/60 resize-none font-mono text-xs"
                />
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2 pt-1">
                <button onClick={onMoveUp} disabled={index === 0}
                  className="p-1.5 rounded-lg bg-gray-800 text-gray-400 hover:text-white disabled:opacity-30 transition-colors">
                  <ChevronUp className="w-3.5 h-3.5" />
                </button>
                <button onClick={onMoveDown} disabled={index === total - 1}
                  className="p-1.5 rounded-lg bg-gray-800 text-gray-400 hover:text-white disabled:opacity-30 transition-colors">
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
                <button onClick={onDelete}
                  className="p-1.5 rounded-lg bg-red-900/30 text-red-400 hover:bg-red-900/60 transition-colors ml-auto">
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

// ── Progress Panel ────────────────────────────────────────────────────────────
function ProgressPanel({ status }: { status: PipelineStatus | null }) {
  if (!status) return null;

  return (
    <div className="bg-gray-900/60 border border-gray-800/60 rounded-xl p-4 space-y-4">
      {/* Overall progress */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-white">{status.fase_nome}</span>
          <span className="text-xs text-gray-500">{status.progresso}%</span>
        </div>
        <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-lime-400 rounded-full"
            animate={{ width: `${status.progresso}%` }}
            transition={{ duration: 0.5 }}
          />
        </div>
      </div>

      {/* Fases */}
      <div className="space-y-1.5">
        {PIPELINE_FASES.map(({ n, icon: Icon, label }) => {
          const done = status.fase > n || (status.fase === n && status.progresso >= 99);
          const active = status.fase === n && !done;
          return (
            <div key={n} className={`flex items-center gap-2.5 text-xs rounded-lg px-3 py-2
              ${done ? 'bg-green-900/20 text-green-400' : active ? 'bg-lime-900/20 text-lime-400' : 'text-gray-600'}`}>
              {done ? <CheckCircle2 className="w-3.5 h-3.5" /> :
               active ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> :
               <Icon className="w-3.5 h-3.5" />}
              {label}
              {/* Cenas status inline */}
              {n === 3 && status.cenas.length > 0 && (
                <div className="flex gap-1 ml-auto">
                  {status.cenas.map(c => (
                    <span key={c.numero} className={`w-2 h-2 rounded-full
                      ${c.status==='ok'?'bg-green-400':c.status==='processing'?'bg-lime-400 animate-pulse':c.status==='failed'?'bg-red-400':'bg-gray-700'}`} />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Log */}
      {status.log.length > 0 && (
        <div className="bg-black/30 rounded-lg p-3 max-h-28 overflow-y-auto">
          {status.log.slice(-8).map((line, i) => (
            <p key={i} className="text-xs text-gray-500 font-mono leading-relaxed">{line}</p>
          ))}
        </div>
      )}

      {/* Erro */}
      {status.erro && (
        <div className="flex items-start gap-2 bg-red-900/20 border border-red-800/40 rounded-lg p-3">
          <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
          <p className="text-xs text-red-300">{status.erro}</p>
        </div>
      )}
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function VideoProducerPage() {
  const [format, setFormat] = useState<FormatoId>('comercial');
  const [briefing, setBriefing] = useState<Briefing>({
    produto: '', mensagem_chave: '', publico: 'empresas B2B, gestores de TI',
    tom: 'profissional, cinematic, inspirador', idioma: 'pt-BR',
  });
  const [roteiro, setRoteiro] = useState<Roteiro | null>(null);
  const [scenes, setScenes] = useState<Cena[]>([]);
  const [expandedScene, setExpandedScene] = useState<number | null>(null);
  const [briefingOpen, setBriefingOpen] = useState(true);
  const [generatingRoteiro, setGeneratingRoteiro] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [status, setStatus] = useState<PipelineStatus | null>(null);
  const [dryRun, setDryRun] = useState(false);
  const pollRef = useRef<NodeJS.Timeout | null>(null);
  const fmt = FORMATOS[format];
  const totalDur = scenes.reduce((s, c) => s + c.duracao_segundos, 0);

  const stopPolling = () => { if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; } };

  const startPolling = useCallback(() => {
    stopPolling();
    pollRef.current = setInterval(async () => {
      try {
        const r = await fetch('/api/video/status');
        const s: PipelineStatus = await r.json();
        setStatus(s);
        if (s.finalizado || s.erro) {
          stopPolling();
          setGenerating(false);
          if (s.finalizado) toast.success('Vídeo produzido com sucesso!');
          if (s.erro) toast.error(s.erro);
        }
      } catch {}
    }, 2500);
  }, []);

  useEffect(() => () => stopPolling(), []);

  const handleGerarRoteiro = async () => {
    if (!briefing.produto.trim()) { toast.error('Informe o produto/tema'); return; }
    setGeneratingRoteiro(true);
    try {
      const r = await fetch('/api/video/roteiro', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ briefing, tipo: format }),
      });
      const data = await r.json();
      if (!data.ok) throw new Error(data.error);
      setRoteiro(data.roteiro);
      setScenes(data.roteiro.cenas);
      setBriefingOpen(false);
      toast.success(`Roteiro gerado: "${data.roteiro.titulo}"`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Erro ao gerar roteiro');
    } finally {
      setGeneratingRoteiro(false);
    }
  };

  const handleGerarVideo = async () => {
    if (!scenes.length) { toast.error('Gere um roteiro primeiro'); return; }
    await fetch('/api/video/status', { method: 'DELETE' });
    setStatus(null);
    setGenerating(true);
    try {
      const r = await fetch('/api/video/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          briefing: { ...briefing, ratio: fmt.ratio },
          roteiro: { ...(roteiro ?? {}), cenas: scenes },
          tipo: format,
          dryRun,
        }),
      });
      const data = await r.json();
      if (!data.ok) throw new Error(data.error);
      toast.info('Pipeline iniciado — acompanhe o progresso abaixo');
      startPolling();
    } catch (e) {
      setGenerating(false);
      toast.error(e instanceof Error ? e.message : 'Erro ao iniciar pipeline');
    }
  };

  const addScene = () => {
    const n = scenes.length + 1;
    setScenes(prev => [...prev, {
      numero: n, duracao_segundos: 6, descricao: '', narracao: '',
      prompt_visual: '', tipo_cena: 'desenvolvimento',
    }]);
    setExpandedScene(n - 1);
  };

  const updateScene = (i: number, c: Cena) => setScenes(prev => prev.map((s, idx) => idx === i ? c : s));
  const deleteScene = (i: number) => setScenes(prev => prev.filter((_, idx) => idx !== i).map((s, idx) => ({ ...s, numero: idx + 1 })));
  const moveScene = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= scenes.length) return;
    setScenes(prev => { const a = [...prev]; [a[i], a[j]] = [a[j], a[i]]; return a.map((s, idx) => ({ ...s, numero: idx + 1 })); });
  };

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      {/* Ambient */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-20 left-1/4 w-96 h-96 bg-violet-600/5 rounded-full blur-3xl" />
        <div className="absolute bottom-40 right-1/4 w-80 h-80 bg-lime-500/5 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="flex items-start justify-between mb-8">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <Film className="w-7 h-7 text-violet-400" />
              <h1 className="text-2xl md:text-3xl font-bold">Video Producer</h1>
              <span className="text-xs px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-400 border border-violet-500/30 font-medium">
                Seedance 2.0 · Kokoro TTS · YuE
              </span>
            </div>
            <p className="text-sm text-gray-500">
              Briefing → Roteiro IA → Cenas · {fmt.desc}
            </p>
          </div>
          <Link href="/" className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-300 transition-colors mt-1">
            <ArrowLeft className="w-3.5 h-3.5" />Home
          </Link>
        </div>

        {/* Format Selector */}
        <div className="flex gap-2 mb-6 flex-wrap">
          {(Object.entries(FORMATOS) as [FormatoId, typeof FORMATOS.comercial][]).map(([id, f]) => (
            <button key={id} onClick={() => setFormat(id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium border transition-all
                ${format === id ? 'bg-violet-500/20 border-violet-500/40 text-violet-300' : 'border-gray-700/60 bg-gray-800/40 text-gray-400 hover:border-gray-600'}`}>
              <span>{f.icon}</span>
              <span>{f.label}</span>
              <span className="text-xs opacity-60">{f.desc.split('·')[0].trim()}</span>
            </button>
          ))}
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-[1fr_380px] gap-6">

          {/* LEFT: Briefing + Scenes */}
          <div className="space-y-4">

            {/* Briefing Card */}
            <div className="bg-gray-900/60 border border-gray-800/60 rounded-xl overflow-hidden">
              <button
                className="w-full flex items-center justify-between px-5 py-4 hover:bg-gray-800/30 transition-colors"
                onClick={() => setBriefingOpen(v => !v)}
              >
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-violet-400" />
                  <span className="font-semibold text-sm">Briefing</span>
                  {briefing.produto && !briefingOpen && (
                    <span className="text-xs text-gray-500 ml-2">{briefing.produto}</span>
                  )}
                </div>
                {briefingOpen ? <ChevronUp className="w-4 h-4 text-gray-500" /> : <ChevronDown className="w-4 h-4 text-gray-500" />}
              </button>

              <AnimatePresence>
                {briefingOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <div className="px-5 pb-5 space-y-4 border-t border-gray-800/60">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
                        <div className="md:col-span-2">
                          <label className="text-xs text-gray-500 mb-1.5 block">Produto / Empresa / Tema <span className="text-red-400">*</span></label>
                          <input value={briefing.produto} onChange={e => setBriefing(p => ({ ...p, produto: e.target.value }))}
                            placeholder="Ex: Allged IT, Nike Air Max, Melodic Techno..."
                            className="w-full bg-gray-800 border border-gray-700/60 rounded-xl px-4 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-violet-400/60" />
                        </div>
                        <div className="md:col-span-2">
                          <label className="text-xs text-gray-500 mb-1.5 block">Mensagem-chave</label>
                          <input value={briefing.mensagem_chave} onChange={e => setBriefing(p => ({ ...p, mensagem_chave: e.target.value }))}
                            placeholder="O que o espectador deve sentir ou fazer após o vídeo..."
                            className="w-full bg-gray-800 border border-gray-700/60 rounded-xl px-4 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-violet-400/60" />
                        </div>
                        <div>
                          <label className="text-xs text-gray-500 mb-1.5 block">Público-alvo</label>
                          <input value={briefing.publico} onChange={e => setBriefing(p => ({ ...p, publico: e.target.value }))}
                            className="w-full bg-gray-800 border border-gray-700/60 rounded-xl px-4 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-violet-400/60" />
                        </div>
                        <div>
                          <label className="text-xs text-gray-500 mb-1.5 block">Idioma narração</label>
                          <select value={briefing.idioma} onChange={e => setBriefing(p => ({ ...p, idioma: e.target.value }))}
                            className="w-full bg-gray-800 border border-gray-700/60 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-violet-400/60">
                            <option value="pt-BR">Português (BR)</option>
                            <option value="en-US">English (US)</option>
                            <option value="es-ES">Español</option>
                          </select>
                        </div>
                        <div className="md:col-span-2">
                          <label className="text-xs text-gray-500 mb-1.5 block">Tom / Estilo</label>
                          <div className="flex flex-wrap gap-1.5 mb-2">
                            {TOM_TAGS.map(t => (
                              <button key={t} onClick={() => setBriefing(p => ({
                                ...p, tom: p.tom.includes(t) ? p.tom.split(', ').filter(x => x !== t).join(', ') : [p.tom, t].filter(Boolean).join(', ')
                              }))}
                                className={`text-xs px-2.5 py-1 rounded-lg border transition-all
                                  ${briefing.tom.includes(t) ? 'bg-violet-500/20 border-violet-500/40 text-violet-300' : 'bg-gray-800/60 border-gray-700/40 text-gray-500 hover:text-gray-300 hover:border-gray-600'}`}>
                                {t}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* IKR badge */}
            {roteiro?.ikr && (
              <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}
                className="bg-violet-900/20 border border-violet-800/40 rounded-xl px-4 py-3">
                <p className="text-xs text-violet-400 font-medium mb-0.5">IKR — Resultado Ideal</p>
                <p className="text-sm text-violet-200">{roteiro.ikr}</p>
                <div className="flex gap-3 mt-2">
                  {roteiro.genero_musical && <span className="text-xs text-gray-500">🎵 {roteiro.genero_musical}</span>}
                  {roteiro.mood_geral && <span className="text-xs text-gray-500">✨ {roteiro.mood_geral}</span>}
                </div>
              </motion.div>
            )}

            {/* Scenes Header */}
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-gray-300 flex items-center gap-2">
                <Clapperboard className="w-4 h-4 text-violet-400" />
                Cenas ({scenes.length}) · {totalDur}s / {fmt.duracao}s
                {totalDur !== fmt.duracao && (
                  <span className={`text-xs ${Math.abs(totalDur - fmt.duracao) > 2 ? 'text-orange-400' : 'text-yellow-400'}`}>
                    ({totalDur > fmt.duracao ? '+' : ''}{totalDur - fmt.duracao}s)
                  </span>
                )}
              </h2>
              <div className="flex gap-2">
                <button onClick={() => setExpandedScene(expandedScene === null ? 0 : null)}
                  className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-300 transition-colors">
                  {expandedScene !== null ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  {expandedScene !== null ? 'Colapsar' : 'Expandir'} tudo
                </button>
                <button onClick={addScene}
                  className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-violet-500/20 border border-violet-500/40 text-violet-300 hover:bg-violet-500/30 transition-all">
                  <Plus className="w-3.5 h-3.5" />Cena
                </button>
              </div>
            </div>

            {/* Scene List */}
            <div className="space-y-2">
              {scenes.length === 0 ? (
                <div className="text-center py-12 text-gray-600 border border-dashed border-gray-800 rounded-xl">
                  <Film className="w-10 h-10 mx-auto mb-3 opacity-30" />
                  <p className="text-sm">Gere um roteiro com IA ou adicione cenas manualmente</p>
                </div>
              ) : scenes.map((cena, i) => (
                <SceneCard
                  key={cena.numero}
                  cena={cena} index={i} total={scenes.length}
                  expanded={expandedScene === i}
                  onToggle={() => setExpandedScene(expandedScene === i ? null : i)}
                  onChange={(c) => updateScene(i, c)}
                  onDelete={() => deleteScene(i)}
                  onMoveUp={() => moveScene(i, -1)}
                  onMoveDown={() => moveScene(i, 1)}
                  pipelineStatus={status?.cenas[i]}
                />
              ))}
            </div>
          </div>

          {/* RIGHT: Controls + Progress + Result */}
          <div className="space-y-4">

            {/* Generate Roteiro */}
            <div className="bg-gray-900/60 border border-gray-800/60 rounded-xl p-4 space-y-3">
              <h3 className="text-sm font-semibold text-gray-300 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-violet-400" />Roteiro com IA
              </h3>
              <p className="text-xs text-gray-500">GPT-4o-mini gera {fmt.cenas} cenas cinematográficas com narração e prompts Seedance</p>
              <motion.button
                onClick={handleGerarRoteiro}
                disabled={generatingRoteiro || !briefing.produto.trim()}
                whileHover={!generatingRoteiro ? { scale: 1.02 } : {}}
                whileTap={!generatingRoteiro ? { scale: 0.98 } : {}}
                className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all
                  ${generatingRoteiro || !briefing.produto.trim()
                    ? 'bg-gray-700/50 text-gray-500 cursor-not-allowed'
                    : 'bg-violet-500/20 border border-violet-500/40 text-violet-300 hover:bg-violet-500/30'}`}
              >
                {generatingRoteiro ? <><RefreshCw className="w-4 h-4 animate-spin" />Gerando roteiro...</>
                  : <><Sparkles className="w-4 h-4" />Gerar Roteiro com IA</>}
              </motion.button>
            </div>

            {/* Generate Video */}
            <div className="bg-gray-900/60 border border-gray-800/60 rounded-xl p-4 space-y-3">
              <h3 className="text-sm font-semibold text-gray-300 flex items-center gap-2">
                <Film className="w-4 h-4 text-lime-400" />Gerar Vídeo
              </h3>

              <label className="flex items-center gap-2 cursor-pointer">
                <div onClick={() => setDryRun(v => !v)}
                  className={`relative w-9 h-5 rounded-full transition-colors ${dryRun ? 'bg-orange-500/60' : 'bg-gray-700'}`}>
                  <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all ${dryRun ? 'left-4' : 'left-0.5'}`} />
                </div>
                <span className="text-xs text-gray-400">Dry-run (placeholder, sem créditos KIE)</span>
              </label>

              <motion.button
                onClick={handleGerarVideo}
                disabled={generating || !scenes.length}
                whileHover={!generating && scenes.length > 0 ? { scale: 1.02 } : {}}
                whileTap={!generating && scenes.length > 0 ? { scale: 0.98 } : {}}
                className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl font-semibold text-sm transition-all
                  ${generating || !scenes.length
                    ? 'bg-gray-700/50 text-gray-500 cursor-not-allowed'
                    : 'bg-lime-400 text-black hover:bg-lime-300 shadow-[0_0_20px_rgba(163,230,53,0.2)]'}`}
              >
                {generating
                  ? <><RefreshCw className="w-4 h-4 animate-spin" />Produzindo...</>
                  : <><Film className="w-4 h-4" />Produzir Vídeo ({scenes.length} cenas)</>}
              </motion.button>

              {!dryRun && (
                <p className="text-xs text-gray-600 text-center">
                  ~{Math.ceil(scenes.length * 1.5)} min · {scenes.length} créditos KIE Seedance
                </p>
              )}
            </div>

            {/* Progress */}
            <AnimatePresence>
              {(generating || status) && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <ProgressPanel status={status} />
                </motion.div>
              )}
            </AnimatePresence>

            {/* Result */}
            <AnimatePresence>
              {status?.finalizado && status.video_url && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="bg-gray-900/60 border border-green-800/40 rounded-xl p-4 space-y-3"
                >
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-green-400" />
                    <h3 className="text-sm font-semibold text-green-300">Vídeo pronto!</h3>
                  </div>
                  <video
                    src={status.video_url}
                    controls
                    className="w-full rounded-lg bg-black aspect-video"
                  />
                  <div className="flex gap-2">
                    <a href={status.video_url} download
                      className="flex-1 flex items-center justify-center gap-2 py-2 rounded-xl bg-green-500/20 border border-green-500/40 text-green-300 text-sm font-medium hover:bg-green-500/30 transition-all">
                      <Download className="w-4 h-4" />Baixar MP4
                    </a>
                    <button onClick={() => { setStatus(null); setGenerating(false); }}
                      className="px-4 py-2 rounded-xl bg-gray-800 border border-gray-700 text-gray-400 text-sm hover:text-white transition-colors">
                      Novo
                    </button>
                  </div>
                  {roteiro?.pack_shot?.texto_cta && (
                    <p className="text-xs text-gray-500 text-center">
                      CTA: <span className="text-gray-300">{roteiro.pack_shot.texto_cta}</span>
                    </p>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Metadata */}
            {roteiro && (
              <div className="bg-gray-900/40 border border-gray-800/40 rounded-xl p-4 space-y-2">
                <p className="text-xs text-gray-500 font-medium uppercase tracking-wider">Projeto</p>
                <p className="text-sm text-white font-medium">{roteiro.titulo}</p>
                <div className="text-xs text-gray-600 space-y-1">
                  <p>Formato: {fmt.label} · {fmt.ratio} · {fmt.resolution ?? '720p'}</p>
                  <p>Cenas: {scenes.length} · Duração total: {totalDur}s</p>
                  <p>Musical: {roteiro.genero_musical}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
