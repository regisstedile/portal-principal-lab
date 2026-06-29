'use client';

import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Trash2, Play, Pause, Download, RefreshCw, ArrowLeft, Users, ChevronDown } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';

const VOICES = [
  { id: 'EXAVITQu4vr4xnSDxMaL', name: 'Sarah', desc: 'Madura, confiante' },
  { id: 'CwhRBWXzGAHq8TQ4Fs17', name: 'Roger', desc: 'Casual, ressonante' },
  { id: 'IKne3meq5aSn9XLyUdCD', name: 'Charlie', desc: 'Profundo, energético' },
  { id: 'JBFqnCBsd6RMkjVDRZzb', name: 'George', desc: 'Narrador cativante' },
  { id: 'FGY2WhTYpPnrIDTdsKH5', name: 'Laura', desc: 'Entusiasta, descontraída' },
  { id: 'Xb7hH8MSUJpSbSDYk0k2', name: 'Alice', desc: 'Clara, educativa' },
  { id: 'XrExE9yKIg1WjnnlVkGX', name: 'Matilda', desc: 'Profissional' },
  { id: 'cgSgspJ2msm6clMCkdW9', name: 'Jessica', desc: 'Calorosa, animada' },
  { id: 'nPczCjzI2devNBz1zQrb', name: 'Brian', desc: 'Profundo, confortante' },
  { id: 'onwK4e9ZLuTAKqWW03F9', name: 'Daniel', desc: 'Locutor firme' },
  { id: 'pFZP5JQG7iQjIQuC4Bku', name: 'Lily', desc: 'Voz de atriz' },
  { id: 'stXZNoy9Gjeg22FMuLqO', name: 'Mulher BR', desc: 'Voz feminina brasileira' },
];

const VOICE_COLORS = [
  'border-lime-500/50 bg-lime-500/10',
  'border-blue-500/50 bg-blue-500/10',
  'border-purple-500/50 bg-purple-500/10',
  'border-orange-500/50 bg-orange-500/10',
];

const AUDIO_TAGS = ['[laughing]', '[whispering]', '[sighing]', '[pausing]', '[excited]', '[sad]', '[applause]', '[footsteps]'];

const TEMPLATES = [
  {
    label: 'Podcast PT-BR',
    inputs: [
      { text: 'Olá pessoal, bem-vindos a mais um episódio do nosso podcast!', voice_id: 'stXZNoy9Gjeg22FMuLqO' },
      { text: 'Hoje temos um tema muito interessante sobre inteligência artificial.', voice_id: 'nPczCjzI2devNBz1zQrb' },
      { text: '[excited] Exatamente! Vamos falar sobre os últimos avanços em 2025.', voice_id: 'stXZNoy9Gjeg22FMuLqO' },
    ],
  },
  {
    label: 'Diálogo Dramático',
    inputs: [
      { text: '[whispering] Você não deveria estar aqui...', voice_id: 'JBFqnCBsd6RMkjVDRZzb' },
      { text: 'Eu sei. Mas precisava te ver.', voice_id: 'EXAVITQu4vr4xnSDxMaL' },
      { text: '[sighing] Isso vai mudar tudo entre nós.', voice_id: 'JBFqnCBsd6RMkjVDRZzb' },
    ],
  },
  {
    label: 'Apresentação Comercial',
    inputs: [
      { text: 'Bem-vindo ao futuro dos negócios digitais.', voice_id: 'onwK4e9ZLuTAKqWW03F9' },
      { text: 'Nossa plataforma aumenta sua produtividade em até 300 por cento.', voice_id: 'cjVigY5qzO86Huf0OWal' },
      { text: '[excited] Experimente grátis por 30 dias. Sem cartão de crédito.', voice_id: 'onwK4e9ZLuTAKqWW03F9' },
    ],
  },
];

type Turn = { text: string; voice_id: string };

function AudioPlayer({ url }: { url: string }) {
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);

  const toggle = () => {
    const a = ref.current;
    if (!a) return;
    playing ? (a.pause(), setPlaying(false)) : (a.play(), setPlaying(true));
  };

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
      className="bg-gray-800/60 border border-lime-500/30 rounded-2xl p-5">
      <audio ref={ref} src={url}
        onTimeUpdate={() => { const a = ref.current; if (a?.duration) setProgress(a.currentTime / a.duration * 100); }}
        onEnded={() => { setPlaying(false); setProgress(0); }} />
      <div className="flex items-center gap-4 mb-3">
        <button onClick={toggle}
          className="w-12 h-12 rounded-full bg-lime-400 text-black flex items-center justify-center hover:bg-lime-300 transition-colors shadow-[0_0_16px_rgba(163,230,53,0.4)]">
          {playing ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
        </button>
        <div className="flex-1">
          <p className="text-sm text-white font-medium mb-2">Diálogo gerado</p>
          <div className="h-1.5 bg-gray-700 rounded-full overflow-hidden">
            <div className="h-full bg-lime-400 rounded-full transition-all" style={{ width: `${progress}%` }} />
          </div>
        </div>
        <a href={url} download={`dialogue-${Date.now()}.mp3`}
          className="p-2 text-gray-400 hover:text-lime-400 transition-colors">
          <Download className="w-5 h-5" />
        </a>
      </div>
    </motion.div>
  );
}

export default function DialoguePage() {
  const [turns, setTurns] = useState<Turn[]>([
    { text: 'Olá! Bem-vindo ao nosso podcast.', voice_id: 'EXAVITQu4vr4xnSDxMaL' },
    { text: 'Obrigado! Estou animado para estar aqui.', voice_id: 'CwhRBWXzGAHq8TQ4Fs17' },
  ]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  const addTurn = () => setTurns(t => [...t, { text: '', voice_id: VOICES[t.length % VOICES.length].id }]);
  const removeTurn = (i: number) => setTurns(t => t.filter((_, idx) => idx !== i));
  const updateTurn = (i: number, field: keyof Turn, val: string) =>
    setTurns(t => t.map((turn, idx) => idx === i ? { ...turn, [field]: val } : turn));
  const insertTag = (i: number, tag: string) =>
    updateTurn(i, 'text', turns[i].text + (turns[i].text && !turns[i].text.endsWith(' ') ? ' ' : '') + tag + ' ');

  const applyTemplate = (tpl: typeof TEMPLATES[0]) => setTurns(tpl.inputs);

  const generate = async () => {
    const valid = turns.filter(t => t.text.trim() && t.voice_id);
    if (valid.length < 1) { toast.error('Adicione pelo menos 1 fala'); return; }
    setLoading(true);
    setResult(null);
    try {
      const r = await fetch('/api/text-to-dialogue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ inputs: valid }),
      });
      if (!r.ok) {
        const err = await r.json();
        if (err.fix) { toast.error(err.error, { description: err.fix, duration: 8000 }); return; }
        throw new Error(err.error ?? 'Erro');
      }
      const blob = await r.blob();
      setResult(URL.createObjectURL(blob));
      toast.success('Diálogo gerado!');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Erro');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-gray-950 text-white pb-20">
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-80 h-80 bg-purple-400/5 rounded-full blur-3xl" />
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-blue-400/5 rounded-full blur-3xl" />
      </div>

      <div className="max-w-3xl mx-auto px-6 py-10 relative z-10">
        {/* Header */}
        <div className="flex items-start justify-between mb-10">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="text-3xl">🎙️</span>
              <h1 className="text-2xl md:text-3xl font-bold">
                Text to Dialogue
                <span className="text-purple-400"> Multi-Speaker</span>
              </h1>
            </div>
            <p className="text-sm text-gray-500">
              Gere áudio com múltiplas vozes · audio tags [laughing] [whispering] · Eleven v3
            </p>
          </div>
          <Link href="/" className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-300 transition-colors mt-1">
            <ArrowLeft className="w-3.5 h-3.5" />Home
          </Link>
        </div>

        {/* Templates */}
        <div className="bg-gray-900/40 border border-gray-800/60 rounded-2xl p-4 mb-6">
          <p className="text-xs text-gray-500 mb-3 flex items-center gap-1.5"><Users className="w-3.5 h-3.5" />Templates rápidos</p>
          <div className="flex flex-wrap gap-2">
            {TEMPLATES.map(tpl => (
              <button key={tpl.label} onClick={() => applyTemplate(tpl)}
                className="px-3 py-1.5 rounded-lg bg-gray-800 border border-gray-700/50 hover:border-purple-500/40 text-xs text-gray-300 hover:text-white transition-all">
                {tpl.label}
              </button>
            ))}
          </div>
        </div>

        {/* Turns */}
        <div className="space-y-3 mb-6">
          <AnimatePresence>
            {turns.map((turn, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
                className={`border rounded-2xl p-4 ${VOICE_COLORS[i % VOICE_COLORS.length]}`}>
                <div className="flex items-center gap-3 mb-3">
                  <span className="text-xs text-gray-400 font-mono w-5">#{i + 1}</span>
                  <div className="relative flex-1">
                    <select value={turn.voice_id} onChange={e => updateTurn(i, 'voice_id', e.target.value)}
                      className="w-full bg-gray-800/80 border border-gray-700/50 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:border-purple-500 appearance-none pr-8">
                      {VOICES.map(v => <option key={v.id} value={v.id}>{v.name} — {v.desc}</option>)}
                    </select>
                    <ChevronDown className="absolute right-2 top-2 w-4 h-4 text-gray-400 pointer-events-none" />
                  </div>
                  <button onClick={() => removeTurn(i)} disabled={turns.length <= 1}
                    className="p-1.5 text-gray-600 hover:text-red-400 transition-colors disabled:opacity-30">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <textarea value={turn.text} onChange={e => updateTurn(i, 'text', e.target.value)}
                  placeholder="Digite o texto... use [laughing] [whispering] [excited] para emoção"
                  rows={2}
                  className="w-full bg-gray-900/60 border border-gray-700/40 rounded-xl px-4 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-purple-400/60 resize-none mb-2" />

                <div className="flex flex-wrap gap-1.5">
                  {AUDIO_TAGS.map(tag => (
                    <button key={tag} onClick={() => insertTag(i, tag)}
                      className="text-xs px-2 py-0.5 rounded bg-gray-800/60 border border-gray-700/30 text-gray-500 hover:text-purple-400 hover:border-purple-500/40 transition-all font-mono">
                      {tag}
                    </button>
                  ))}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        <div className="flex gap-3 mb-6">
          <button onClick={addTurn}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-700/60 bg-gray-800/40 text-gray-300 text-sm hover:border-gray-600 hover:bg-gray-800/60 transition-all">
            <Plus className="w-4 h-4" />Adicionar Fala
          </button>
          <motion.button onClick={generate} disabled={loading}
            whileHover={!loading ? { scale: 1.02 } : {}} whileTap={!loading ? { scale: 0.98 } : {}}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl font-semibold text-sm transition-all
              ${loading ? 'bg-gray-700/50 text-gray-500 cursor-not-allowed' : 'bg-purple-500 text-white hover:bg-purple-400 shadow-[0_0_20px_rgba(168,85,247,0.3)]'}`}>
            {loading ? <><RefreshCw className="w-4 h-4 animate-spin" />Gerando...</> : <><Users className="w-4 h-4" />Gerar Diálogo</>}
          </motion.button>
        </div>

        <AnimatePresence>
          {result && <AudioPlayer url={result} />}
        </AnimatePresence>
      </div>
    </div>
  );
}
