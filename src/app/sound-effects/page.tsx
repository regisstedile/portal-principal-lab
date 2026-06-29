'use client';

import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Zap, Play, Pause, Download, RefreshCw, ArrowLeft, Volume2 } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';

// ── Templates por categoria ────────────────────────────────────────────────────
const TEMPLATES = [
  {
    category: 'Loops Musicais',
    icon: '🥁',
    items: [
      { label: '90s Hip-Hop Drum', prompt: '90s hip-hop drum loop, 90 BPM, punchy kick, crispy snare' },
      { label: 'Techno Kick Loop', prompt: 'four-on-the-floor techno kick drum loop, 128 BPM, dark and driving' },
      { label: 'Lo-fi Drum Break', prompt: 'lo-fi hip hop drum break, dusty vinyl texture, 85 BPM, jazzy' },
      { label: 'Trap Hi-Hat Roll', prompt: 'trap hi-hat roll pattern, fast triplets, 140 BPM' },
    ],
  },
  {
    category: 'Stabs & One-Shots',
    icon: '⚡',
    items: [
      { label: 'Brass Stab', prompt: 'vintage brass stab in F minor, punchy, one-shot, orchestral' },
      { label: 'Sub Bass Hit', prompt: 'deep sub bass impact hit, heavy, cinematic boom' },
      { label: 'Synth Lead Stab', prompt: 'sharp analog synth stab, acidic, one-shot, 80s feel' },
      { label: 'Piano Chord Hit', prompt: 'grand piano chord stab in C major, bright, one-shot' },
    ],
  },
  {
    category: 'Atmosferas',
    icon: '🌊',
    items: [
      { label: 'Synth Pad Dark', prompt: 'atmospheric synth pad, dark ambient, subtle modulation, evolving texture' },
      { label: 'Drone Tensão', prompt: 'cinematic drone, tense and building, low frequency hum, suspenseful' },
      { label: 'Rain Ambient', prompt: 'soft rain ambience, gentle drops on window, peaceful background atmosphere' },
      { label: 'Space Texture', prompt: 'deep space ambient texture, ethereal, weightless, futuristic' },
    ],
  },
  {
    category: 'Transições',
    icon: '🎚️',
    items: [
      { label: 'Whoosh Up', prompt: 'fast whoosh rising transition, energetic, swoosh upward' },
      { label: 'Reverse Cymbal', prompt: 'reverse cymbal crash build-up, 2 seconds, dramatic tension' },
      { label: 'Glitch Transition', prompt: 'glitch effect transition, stuttering digital artifacts, electronic malfunction' },
      { label: 'Vinyl Scratch', prompt: 'vinyl record scratch, DJ style, sharp and rhythmic' },
    ],
  },
  {
    category: 'Cinematic',
    icon: '🎬',
    items: [
      { label: 'Epic Braaam', prompt: 'massive cinematic braam hit, epic trailer impact, deep brass and sub bass' },
      { label: 'Tension Build', prompt: 'orchestral tension build, strings rising, dramatic climax approach' },
      { label: 'Sci-Fi UI', prompt: 'futuristic sci-fi UI interface sound, digital beep, clean and precise' },
      { label: 'Horror Sting', prompt: 'horror jump scare sting, sharp violins, sudden impact, scary' },
    ],
  },
];

// ── Audio Player ───────────────────────────────────────────────────────────────
function AudioPlayer({ url, filename }: { url: string; filename: string }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);

  const toggle = () => {
    const a = audioRef.current;
    if (!a) return;
    if (playing) { a.pause(); setPlaying(false); }
    else { a.play(); setPlaying(true); }
  };

  const handleTimeUpdate = () => {
    const a = audioRef.current;
    if (a && a.duration) setProgress((a.currentTime / a.duration) * 100);
  };

  const handleEnded = () => { setPlaying(false); setProgress(0); };

  const download = () => {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gray-800/60 border border-lime-500/30 rounded-2xl p-5"
    >
      <audio
        ref={audioRef}
        src={url}
        onTimeUpdate={handleTimeUpdate}
        onEnded={handleEnded}
      />
      <div className="flex items-center gap-4 mb-4">
        <button
          onClick={toggle}
          className="w-12 h-12 rounded-full bg-lime-400 text-black flex items-center justify-center hover:bg-lime-300 transition-colors shadow-[0_0_16px_rgba(163,230,53,0.4)]"
        >
          {playing ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
        </button>
        <div className="flex-1">
          <p className="text-sm text-white font-medium mb-2 truncate">{filename}</p>
          <div className="h-1.5 bg-gray-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-lime-400 rounded-full transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
        <button
          onClick={download}
          className="p-2 text-gray-400 hover:text-lime-400 transition-colors"
          title="Download"
        >
          <Download className="w-5 h-5" />
        </button>
      </div>
      <p className="text-xs text-gray-500">Clique para reproduzir · Baixar para usar no seu projeto</p>
    </motion.div>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────────────
export default function SoundEffectsPage() {
  const [prompt, setPrompt] = useState('');
  const [duration, setDuration] = useState(0);
  const [influence, setInfluence] = useState(0.3);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ url: string; filename: string } | null>(null);
  const [history, setHistory] = useState<{ url: string; filename: string; prompt: string }[]>([]);

  const generate = async (customPrompt?: string) => {
    const p = customPrompt ?? prompt;
    if (!p.trim()) { toast.error('Digite um prompt'); return; }

    setLoading(true);
    setResult(null);
    try {
      const body: Record<string, unknown> = { text: p, prompt_influence: influence };
      if (duration > 0) body.duration_seconds = duration;

      const r = await fetch('/api/music/sound-effects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (!r.ok) {
        const err = await r.json();
        if (err.fix) {
          toast.error(err.error, { description: err.fix, duration: 8000 });
          return;
        }
        throw new Error(err.error ?? 'Erro na geração');
      }

      const blob = await r.blob();
      const url = URL.createObjectURL(blob);
      const filename = `sfx-${Date.now()}.wav`;
      setResult({ url, filename });
      setHistory((prev) => [{ url, filename, prompt: p }, ...prev.slice(0, 7)]);
      toast.success('Sound effect gerado!');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Erro');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-gray-950 text-white pb-20">
      {/* Ambient */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-80 h-80 bg-lime-400/5 rounded-full blur-3xl" />
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-yellow-400/5 rounded-full blur-3xl" />
      </div>

      <div className="max-w-4xl mx-auto px-6 py-10 relative z-10">
        {/* Header */}
        <div className="flex items-start justify-between mb-10">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="text-3xl">⚡</span>
              <h1 className="text-2xl md:text-3xl font-bold">
                Sound Effects
                <span className="text-lime-400"> ElevenLabs</span>
              </h1>
            </div>
            <p className="text-sm text-gray-500">
              Gere loops, stabs, atmosferas e one-shots com texto · até 30s · WAV 48kHz
            </p>
          </div>
          <Link
            href="/music-generator"
            className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-300 transition-colors mt-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Music Generator
          </Link>
        </div>

        {/* Main input */}
        <div className="bg-gray-900/60 border border-gray-700/50 rounded-2xl p-6 mb-6">
          <label className="text-xs text-gray-400 mb-2 block">Prompt</label>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ex: 90s hip-hop drum loop, 90 BPM, punchy kick..."
            rows={3}
            className="w-full bg-gray-800/60 border border-gray-700/60 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-lime-400/60 resize-none mb-4"
          />

          <div className="grid grid-cols-2 gap-4 mb-5">
            <div>
              <label className="text-xs text-gray-400 mb-2 block">
                Duração: <span className="text-white font-mono">{duration === 0 ? 'Auto' : `${duration}s`}</span>
              </label>
              <input
                type="range"
                min={0}
                max={30}
                step={1}
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                className="w-full accent-lime-400"
              />
              <div className="flex justify-between text-xs text-gray-600 mt-1">
                <span>Auto</span><span>30s</span>
              </div>
            </div>
            <div>
              <label className="text-xs text-gray-400 mb-2 block">
                Influência do Prompt: <span className="text-white font-mono">{Math.round(influence * 100)}%</span>
              </label>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={influence}
                onChange={(e) => setInfluence(Number(e.target.value))}
                className="w-full accent-lime-400"
              />
              <div className="flex justify-between text-xs text-gray-600 mt-1">
                <span>Criativo</span><span>Literal</span>
              </div>
            </div>
          </div>

          <motion.button
            onClick={() => generate()}
            disabled={loading || !prompt.trim()}
            whileHover={!loading && prompt.trim() ? { scale: 1.02 } : {}}
            whileTap={!loading && prompt.trim() ? { scale: 0.98 } : {}}
            className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl font-semibold transition-all
              ${loading || !prompt.trim()
                ? 'bg-gray-700/50 text-gray-500 cursor-not-allowed'
                : 'bg-lime-400 text-black hover:bg-lime-300 shadow-[0_0_20px_rgba(163,230,53,0.3)]'}`}
          >
            {loading ? (
              <><RefreshCw className="w-4 h-4 animate-spin" />Gerando...</>
            ) : (
              <><Zap className="w-4 h-4" />Gerar Sound Effect</>
            )}
          </motion.button>
        </div>

        {/* Result */}
        <AnimatePresence>
          {result && (
            <div className="mb-6">
              <AudioPlayer url={result.url} filename={result.filename} />
            </div>
          )}
        </AnimatePresence>

        {/* Templates */}
        <div className="space-y-5">
          {TEMPLATES.map((cat) => (
            <div key={cat.category} className="bg-gray-900/40 border border-gray-800/60 rounded-2xl p-5">
              <h3 className="text-sm font-semibold text-gray-300 mb-3 flex items-center gap-2">
                <span>{cat.icon}</span>{cat.category}
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {cat.items.map((item) => (
                  <button
                    key={item.label}
                    onClick={() => {
                      setPrompt(item.prompt);
                      generate(item.prompt);
                    }}
                    disabled={loading}
                    className="text-left px-3 py-2.5 rounded-xl bg-gray-800/60 border border-gray-700/40 hover:border-lime-500/40 hover:bg-gray-800 transition-all disabled:opacity-40 group"
                  >
                    <p className="text-xs font-medium text-white group-hover:text-lime-400 transition-colors">{item.label}</p>
                    <p className="text-xs text-gray-600 mt-0.5 line-clamp-1">{item.prompt.substring(0, 40)}…</p>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* History */}
        {history.length > 1 && (
          <div className="mt-8">
            <h3 className="text-sm font-semibold text-gray-400 mb-3 flex items-center gap-2">
              <Volume2 className="w-4 h-4" />Gerados nesta sessão
            </h3>
            <div className="space-y-3">
              {history.slice(1).map((h, i) => (
                <div key={i} className="bg-gray-900/40 border border-gray-800/40 rounded-xl p-4">
                  <p className="text-xs text-gray-500 mb-2 line-clamp-1">{h.prompt}</p>
                  <AudioPlayer url={h.url} filename={h.filename} />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
