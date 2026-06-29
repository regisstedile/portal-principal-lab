'use client';

import Link from 'next/link';
import {
  Music2, AudioLines, Mic, FileText, Volume2, Disc,
  Video, Layers, Zap, AudioWaveform, FlaskConical,
  AlignCenter, Cpu, Radio, Film, Sparkles,
} from 'lucide-react';

type Tool = {
  label: string;
  desc: string;
  href: string;
  icon: React.ElementType;
  color: string;
  status?: 'ok' | 'warn' | 'off';
};

const TOOLS: { category: string; items: Tool[] }[] = [
  {
    category: 'Música',
    items: [
      { label: 'Suno Music', desc: 'Gera músicas via KIE · polling automático', href: '/kie-music', icon: Music2, color: 'from-lime-400 to-emerald-500', status: 'ok' },
      { label: 'Music Generator', desc: 'Compositor IA com plano de acordes e letras', href: '/music-generator', icon: Radio, color: 'from-purple-400 to-pink-500', status: 'ok' },
      { label: 'Sound Effects', desc: 'Loops, stabs e atmosferas WAV 48kHz', href: '/sound-effects', icon: Volume2, color: 'from-yellow-400 to-orange-500', status: 'ok' },
      { label: 'Music Intelligence', desc: '43k tracks · BPM, Key, Camelot, Similar-to', href: '/references', icon: Disc, color: 'from-blue-400 to-cyan-500', status: 'ok' },
    ],
  },
  {
    category: 'Áudio & Voz',
    items: [
      { label: 'Text to Dialogue', desc: '12 vozes · audio tags · ElevenLabs v3', href: '/dialogue', icon: Mic, color: 'from-violet-400 to-purple-600', status: 'ok' },
      { label: 'Voice Isolator', desc: 'Remove ruído e música · até 500 MB', href: '/voice-isolator', icon: AudioWaveform, color: 'from-cyan-400 to-teal-500', status: 'ok' },
      { label: 'Speech to Text', desc: 'Whisper · timestamps · diarização · SRT', href: '/transcribe', icon: FileText, color: 'from-emerald-400 to-green-600', status: 'ok' },
      { label: 'Audio Analyst', desc: 'Analisa áudio com Gemini · reverse prompt', href: '/audio-analyst', icon: AudioLines, color: 'from-rose-400 to-red-600', status: 'ok' },
      { label: 'Forced Alignment', desc: 'Alinha transcrição em timestamps exatos', href: '/forced-alignment', icon: AlignCenter, color: 'from-amber-400 to-yellow-600', status: 'warn' },
    ],
  },
  {
    category: 'Vídeo & Visual',
    items: [
      { label: 'VEO-3 Generator', desc: 'Prompts XML em 13 etapas · personagens realistas', href: '/generator', icon: Video, color: 'from-lime-400 to-green-500', status: 'ok' },
      { label: 'Video Producer', desc: 'Briefing → Roteiro → Seedance + TTS + YuE + CapCut', href: '/video-producer', icon: Film, color: 'from-violet-400 to-purple-600', status: 'ok' },
      { label: 'Video Composer', desc: 'Roteiro → TTS + SFX por cena via ElevenLabs', href: '/video-composer', icon: Sparkles, color: 'from-orange-400 to-amber-500', status: 'ok' },
      { label: 'Instrument Studio', desc: 'Geração de samples e instrumentos virtuais', href: '/instrument-studio', icon: FlaskConical, color: 'from-pink-400 to-fuchsia-600', status: 'ok' },
    ],
  },
  {
    category: 'Pipelines',
    items: [
      { label: 'Audio Pipeline', desc: 'Isola → transcreve → gera em lote', href: '/pipelines/audio', icon: Layers, color: 'from-gray-400 to-slate-500', status: 'ok' },
      { label: 'Video Pipeline', desc: 'Pipeline completo vídeo: corte, voz, legenda', href: '/pipelines/video', icon: Cpu, color: 'from-indigo-400 to-blue-600', status: 'ok' },
    ],
  },
  {
    category: 'Biblioteca',
    items: [
      { label: 'Ableton Catalog', desc: '132 packs · M4L · templates · drum kits · busca e filtro', href: '/ableton-catalog', icon: Disc, color: 'from-lime-400 to-emerald-500', status: 'ok' },
      { label: 'Sample Packs', desc: '91 packs · 6 gêneros · BPM · descrições · filtro enriquecido', href: '/samples-catalog', icon: Layers, color: 'from-violet-400 to-purple-600', status: 'ok' },
      { label: 'MIDI Catalog', desc: '53k MIDIs · Tom · Modo · BPM · Escala · filtro e virtual scroll', href: '/midi-catalog', icon: Music2, color: 'from-sky-400 to-blue-600', status: 'ok' },
      { label: 'Sample Browser', desc: 'Splice API + 99k locais · CLAP semântico · Presets · Download · Favoritos', href: '/splice', icon: Radio, color: 'from-cyan-400 to-violet-500', status: 'ok' },
    ],
  },
];

const statusDot: Record<string, string> = {
  ok:   'bg-emerald-400',
  warn: 'bg-yellow-400',
  off:  'bg-gray-600',
};

export default function Home() {
  return (
    <div className="min-h-screen bg-gray-950 text-white">
      {/* Header */}
      <header className="border-b border-gray-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-lime-400 rounded-lg flex items-center justify-center">
            <Zap className="w-5 h-5 text-black" />
          </div>
          <span className="font-bold text-lg tracking-tight">AI Studio</span>
          <span className="text-xs text-gray-500 ml-1">local · 192.168.0.7:3000</span>
        </div>
        <div className="flex items-center gap-2 text-xs text-gray-500">
          <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />
          online
        </div>
      </header>

      {/* Tool Grid */}
      <main className="max-w-7xl mx-auto px-6 py-8 space-y-10">
        {TOOLS.map((group) => (
          <section key={group.category}>
            <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-4">
              {group.category}
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {group.items.map((tool) => (
                <Link
                  key={tool.href}
                  href={tool.href}
                  className="group relative bg-gray-900 border border-gray-800 rounded-xl p-4 hover:border-gray-600 hover:bg-gray-800/80 transition-all duration-150"
                >
                  {/* status dot */}
                  {tool.status && (
                    <span className={`absolute top-3 right-3 w-2 h-2 rounded-full ${statusDot[tool.status]}`} />
                  )}
                  {/* icon */}
                  <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${tool.color} flex items-center justify-center mb-3 shadow-sm`}>
                    <tool.icon className="w-5 h-5 text-black" />
                  </div>
                  {/* text */}
                  <p className="font-semibold text-sm text-white mb-1 group-hover:text-lime-300 transition-colors">
                    {tool.label}
                  </p>
                  <p className="text-xs text-gray-500 leading-relaxed">
                    {tool.desc}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </main>
    </div>
  );
}
