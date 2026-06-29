'use client';

import { useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, Copy, Download, RefreshCw, ArrowLeft, FileAudio, Check, Users } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';

type Word = { text: string; start: number; end: number; type: string; speaker_id?: string };

type Result = {
  text: string;
  language_code: string;
  language_probability: number;
  words: Word[];
};

const SPEAKER_COLORS: Record<string, string> = {
  speaker_0: 'text-lime-400',
  speaker_1: 'text-blue-400',
  speaker_2: 'text-purple-400',
  speaker_3: 'text-orange-400',
};

function formatTime(s: number) {
  const m = Math.floor(s / 60);
  const sec = (s % 60).toFixed(1).padStart(4, '0');
  return `${m}:${sec}`;
}

export default function TranscribePage() {
  const [file, setFile] = useState<File | null>(null);
  const [diarize, setDiarize] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [copied, setCopied] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = (f: File) => { setFile(f); setResult(null); };

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setIsDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  }, []);

  const transcribe = async () => {
    if (!file) { toast.error('Selecione um arquivo'); return; }
    setLoading(true); setResult(null);
    try {
      const form = new FormData();
      form.append('audio', file);
      form.append('model_id', 'scribe_v1');
      if (diarize) form.append('diarize', 'true');

      const r = await fetch('/api/speech-to-text', { method: 'POST', body: form });
      if (!r.ok) {
        const err = await r.json();
        throw new Error(err.error ?? 'Erro na transcrição');
      }
      const data = await r.json();
      setResult(data);
      toast.success('Transcrição concluída!');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Erro');
    } finally {
      setLoading(false);
    }
  };

  const copyText = async () => {
    if (!result) return;
    await navigator.clipboard.writeText(result.text);
    setCopied(true);
    toast.success('Texto copiado!');
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadSRT = () => {
    if (!result) return;
    const words = result.words.filter(w => w.type === 'word');
    let srt = '';
    const chunkSize = 8;
    for (let i = 0; i < words.length; i += chunkSize) {
      const chunk = words.slice(i, i + chunkSize);
      const start = chunk[0].start;
      const end = chunk[chunk.length - 1].end;
      const toSRT = (s: number) => {
        const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
        return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${sec.toFixed(3).padStart(6,'0').replace('.', ',')}`;
      };
      srt += `${Math.floor(i / chunkSize) + 1}\n${toSRT(start)} --> ${toSRT(end)}\n${chunk.map(w => w.text).join(' ')}\n\n`;
    }
    const blob = new Blob([srt], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `transcript-${Date.now()}.srt`; a.click();
  };

  // Agrupa palavras por speaker para exibição
  const groupedBySpeaker = result ? (() => {
    const groups: { speaker: string; words: Word[]; start: number }[] = [];
    result.words.filter(w => w.type === 'word').forEach(w => {
      const last = groups[groups.length - 1];
      if (last && last.speaker === (w.speaker_id ?? 'speaker_0')) {
        last.words.push(w);
      } else {
        groups.push({ speaker: w.speaker_id ?? 'speaker_0', words: [w], start: w.start });
      }
    });
    return groups;
  })() : [];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-gray-950 text-white pb-20">
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-80 h-80 bg-emerald-400/5 rounded-full blur-3xl" />
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-teal-400/5 rounded-full blur-3xl" />
      </div>

      <div className="max-w-3xl mx-auto px-6 py-10 relative z-10">
        <div className="flex items-start justify-between mb-10">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="text-3xl">📝</span>
              <h1 className="text-2xl md:text-3xl font-bold">
                Speech to Text
                <span className="text-emerald-400"> Scribe</span>
              </h1>
            </div>
            <p className="text-sm text-gray-500">Transcrição com timestamps · diarização de speakers · exporta SRT</p>
          </div>
          <Link href="/" className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-300 transition-colors mt-1">
            <ArrowLeft className="w-3.5 h-3.5" />Home
          </Link>
        </div>

        {/* Upload */}
        <div
          onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={onDrop}
          onClick={() => inputRef.current?.click()}
          className={`border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-all mb-4
            ${isDragging ? 'border-emerald-400/70 bg-emerald-400/5' : file ? 'border-emerald-500/40 bg-emerald-500/5' : 'border-gray-700/60 bg-gray-900/40 hover:border-gray-600'}`}>
          <input ref={inputRef} type="file" accept="audio/*" className="hidden"
            onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
          {file ? (
            <div>
              <FileAudio className="w-10 h-10 text-emerald-400 mx-auto mb-3" />
              <p className="text-white font-medium">{file.name}</p>
              <p className="text-xs text-gray-500 mt-1">{(file.size / 1024 / 1024).toFixed(1)} MB · clique para trocar</p>
            </div>
          ) : (
            <div>
              <Upload className="w-10 h-10 text-gray-600 mx-auto mb-3" />
              <p className="text-gray-400 font-medium mb-1">Arraste o áudio ou clique para selecionar</p>
              <p className="text-xs text-gray-600">MP3, WAV, M4A, FLAC, OGG · português, inglês, espanhol e mais</p>
            </div>
          )}
        </div>

        {/* Options */}
        <div className="flex items-center gap-3 mb-6">
          <label className="flex items-center gap-2 cursor-pointer">
            <div onClick={() => setDiarize(!diarize)}
              className={`w-10 h-5 rounded-full transition-colors relative ${diarize ? 'bg-emerald-500' : 'bg-gray-700'}`}>
              <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all ${diarize ? 'left-5' : 'left-0.5'}`} />
            </div>
            <span className="text-sm text-gray-400 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" />Diarização de speakers
            </span>
          </label>
        </div>

        <motion.button onClick={transcribe} disabled={!file || loading}
          whileHover={file && !loading ? { scale: 1.02 } : {}} whileTap={file && !loading ? { scale: 0.98 } : {}}
          className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl font-semibold transition-all mb-8
            ${!file || loading ? 'bg-gray-700/50 text-gray-500 cursor-not-allowed' : 'bg-emerald-500 text-black hover:bg-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.3)]'}`}>
          {loading ? <><RefreshCw className="w-4 h-4 animate-spin" />Transcrevendo...</> : <>📝 Transcrever</>}
        </motion.button>

        <AnimatePresence>
          {result && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
              {/* Meta */}
              <div className="flex items-center gap-3 text-xs text-gray-500">
                <span className="bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded font-mono">{result.language_code}</span>
                <span>{Math.round(result.language_probability * 100)}% confiança</span>
                <span>{result.words.filter(w => w.type === 'word').length} palavras</span>
              </div>

              {/* Actions */}
              <div className="flex gap-2">
                <button onClick={copyText}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-800 border border-gray-700/50 text-xs text-gray-400 hover:text-white transition-colors">
                  {copied ? <><Check className="w-3.5 h-3.5 text-emerald-400" />Copiado</> : <><Copy className="w-3.5 h-3.5" />Copiar texto</>}
                </button>
                <button onClick={downloadSRT}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-800 border border-gray-700/50 text-xs text-gray-400 hover:text-white transition-colors">
                  <Download className="w-3.5 h-3.5" />Baixar SRT
                </button>
              </div>

              {/* Transcript */}
              <div className="bg-gray-900/60 border border-gray-800/60 rounded-2xl p-5 space-y-4 max-h-[500px] overflow-y-auto">
                {diarize && groupedBySpeaker.length > 0 ? (
                  groupedBySpeaker.map((g, i) => (
                    <div key={i}>
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`text-xs font-semibold ${SPEAKER_COLORS[g.speaker] ?? 'text-gray-400'}`}>
                          {g.speaker.replace('_', ' ')}
                        </span>
                        <span className="text-xs text-gray-600 font-mono">{formatTime(g.start)}</span>
                      </div>
                      <p className="text-sm text-gray-300 leading-relaxed">
                        {g.words.map(w => w.text).join(' ')}
                      </p>
                    </div>
                  ))
                ) : (
                  <div className="space-y-1">
                    {result.words.filter(w => w.type === 'word').reduce<{ chunks: Word[][] }>((acc, w, i) => {
                      if (i % 20 === 0) acc.chunks.push([]);
                      acc.chunks[acc.chunks.length - 1].push(w);
                      return acc;
                    }, { chunks: [] }).chunks.map((chunk, i) => (
                      <p key={i} className="text-sm text-gray-300 leading-relaxed">
                        <span className="text-xs text-gray-600 font-mono mr-2">{formatTime(chunk[0].start)}</span>
                        {chunk.map(w => w.text).join(' ')}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
