'use client';

import { useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, RefreshCw, ArrowLeft, FileAudio, Download, AlignLeft } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';

type WordAlign = { text: string; start: number; end: number; type: string };

function formatMs(s: number) {
  return `${s.toFixed(3)}s`;
}

function toSRT(words: WordAlign[]): string {
  const chunks: WordAlign[][] = [];
  const chunkSize = 8;
  for (let i = 0; i < words.length; i += chunkSize) chunks.push(words.slice(i, i + chunkSize));

  return chunks.map((chunk, i) => {
    const toTC = (s: number) => {
      const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
      return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${sec.toFixed(3).padStart(6,'0').replace('.', ',')}`;
    };
    return `${i + 1}\n${toTC(chunk[0].start)} --> ${toTC(chunk[chunk.length-1].end)}\n${chunk.map(w => w.text).join(' ')}\n`;
  }).join('\n');
}

export default function ForcedAlignmentPage() {
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<WordAlign[] | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [activeWord, setActiveWord] = useState<number | null>(null);

  const handleFile = (f: File) => { setFile(f); setResult(null); };
  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setIsDragging(false);
    const f = e.dataTransfer.files[0]; if (f) handleFile(f);
  }, []);

  const align = async () => {
    if (!file || !text.trim()) { toast.error('Selecione áudio e insira o texto'); return; }
    setLoading(true); setResult(null);
    try {
      const form = new FormData();
      form.append('audio', file);
      form.append('text', text);
      const r = await fetch('/api/forced-alignment', { method: 'POST', body: form });
      if (!r.ok) { const err = await r.json(); throw new Error(err.error ?? 'Erro'); }
      const data = await r.json();
      const words = (data.words ?? data.alignment ?? []).filter((w: WordAlign) => w.type === 'word' || !w.type);
      setResult(words);
      toast.success(`${words.length} palavras alinhadas!`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Erro');
    } finally {
      setLoading(false);
    }
  };

  const downloadSRT = () => {
    if (!result) return;
    const srt = toSRT(result);
    const blob = new Blob([srt], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `aligned-${Date.now()}.srt`; a.click();
  };

  const downloadJSON = () => {
    if (!result) return;
    const blob = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `aligned-${Date.now()}.json`; a.click();
  };

  const jumpTo = (start: number) => {
    if (audioRef.current) { audioRef.current.currentTime = start; audioRef.current.play(); }
  };

  // Highlight palavra ativa durante reprodução
  const handleTimeUpdate = () => {
    if (!audioRef.current || !result) return;
    const t = audioRef.current.currentTime;
    const idx = result.findIndex(w => t >= w.start && t <= w.end);
    setActiveWord(idx >= 0 ? idx : null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-gray-950 text-white pb-20">
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-80 h-80 bg-orange-400/5 rounded-full blur-3xl" />
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-amber-400/5 rounded-full blur-3xl" />
      </div>

      <div className="max-w-3xl mx-auto px-6 py-10 relative z-10">
        <div className="flex items-start justify-between mb-10">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="text-3xl">🎯</span>
              <h1 className="text-2xl md:text-3xl font-bold">
                Forced Alignment
                <span className="text-orange-400"> ElevenLabs</span>
              </h1>
            </div>
            <p className="text-sm text-gray-500">
              Alinha cada palavra do texto ao timestamp exato no áudio · exporta SRT e JSON
            </p>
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
          className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all mb-4
            ${isDragging ? 'border-orange-400/70 bg-orange-400/5' : file ? 'border-orange-500/40 bg-orange-500/5' : 'border-gray-700/60 bg-gray-900/40 hover:border-gray-600'}`}>
          <input ref={inputRef} type="file" accept="audio/*" className="hidden"
            onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
          {file ? (
            <div>
              <FileAudio className="w-8 h-8 text-orange-400 mx-auto mb-2" />
              <p className="text-white font-medium text-sm">{file.name}</p>
              <p className="text-xs text-gray-500 mt-1">{(file.size / 1024 / 1024).toFixed(1)} MB</p>
            </div>
          ) : (
            <div>
              <Upload className="w-8 h-8 text-gray-600 mx-auto mb-2" />
              <p className="text-gray-400 text-sm mb-1">Arraste o áudio ou clique</p>
              <p className="text-xs text-gray-600">MP3, WAV, M4A, FLAC — máx. 3GB / 10h</p>
            </div>
          )}
        </div>

        {file && (
          <audio ref={audioRef} src={URL.createObjectURL(file)} controls
            onTimeUpdate={handleTimeUpdate}
            className="w-full mb-4 rounded-xl h-10 [&::-webkit-media-controls-panel]:bg-gray-800" />
        )}

        {/* Text input */}
        <div className="mb-4">
          <label className="text-xs text-gray-400 mb-2 block flex items-center gap-1.5">
            <AlignLeft className="w-3.5 h-3.5" />Transcrição exata (texto que será alinhado ao áudio)
          </label>
          <textarea
            value={text}
            onChange={e => setText(e.target.value)}
            placeholder="Digite exatamente o que é falado no áudio..."
            rows={5}
            className="w-full bg-gray-800/60 border border-gray-700/60 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-orange-400/60 resize-none"
          />
          <p className="text-xs text-gray-600 mt-1">{text.trim().split(/\s+/).filter(Boolean).length} palavras</p>
        </div>

        <motion.button onClick={align} disabled={!file || !text.trim() || loading}
          whileHover={file && text.trim() && !loading ? { scale: 1.02 } : {}}
          whileTap={file && text.trim() && !loading ? { scale: 0.98 } : {}}
          className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl font-semibold transition-all mb-8
            ${!file || !text.trim() || loading ? 'bg-gray-700/50 text-gray-500 cursor-not-allowed' : 'bg-orange-500 text-black hover:bg-orange-400 shadow-[0_0_20px_rgba(249,115,22,0.3)]'}`}>
          {loading ? <><RefreshCw className="w-4 h-4 animate-spin" />Alinhando...</> : <>🎯 Alinhar Texto ao Áudio</>}
        </motion.button>

        <AnimatePresence>
          {result && result.length > 0 && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
              {/* Actions */}
              <div className="flex items-center justify-between">
                <p className="text-xs text-gray-400">{result.length} palavras alinhadas</p>
                <div className="flex gap-2">
                  <button onClick={downloadSRT}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-800 border border-gray-700/50 text-xs text-gray-400 hover:text-white transition-colors">
                    <Download className="w-3.5 h-3.5" />SRT
                  </button>
                  <button onClick={downloadJSON}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-800 border border-gray-700/50 text-xs text-gray-400 hover:text-white transition-colors">
                    <Download className="w-3.5 h-3.5" />JSON
                  </button>
                </div>
              </div>

              {/* Word-level alignment */}
              <div className="bg-gray-900/60 border border-gray-800/60 rounded-2xl p-5">
                <p className="text-xs text-gray-500 mb-4">Clique em uma palavra para pular para esse trecho no áudio</p>
                <div className="flex flex-wrap gap-1.5">
                  {result.map((w, i) => (
                    <button
                      key={i}
                      onClick={() => jumpTo(w.start)}
                      className={`px-2 py-1 rounded-lg text-sm font-medium transition-all border
                        ${i === activeWord
                          ? 'bg-orange-500/30 border-orange-500/60 text-orange-300'
                          : 'bg-gray-800/60 border-gray-700/40 text-gray-300 hover:border-orange-500/30 hover:text-white'}`}
                      title={`${formatMs(w.start)} → ${formatMs(w.end)}`}
                    >
                      {w.text}
                    </button>
                  ))}
                </div>
              </div>

              {/* Timeline table */}
              <div className="bg-gray-900/40 border border-gray-800/40 rounded-2xl overflow-hidden">
                <div className="grid grid-cols-3 text-xs text-gray-500 px-4 py-2 border-b border-gray-800/40">
                  <span>Palavra</span><span>Início</span><span>Fim</span>
                </div>
                <div className="max-h-64 overflow-y-auto">
                  {result.map((w, i) => (
                    <div key={i}
                      className={`grid grid-cols-3 text-xs px-4 py-1.5 border-b border-gray-800/20 cursor-pointer transition-colors
                        ${i === activeWord ? 'bg-orange-500/10 text-orange-300' : 'text-gray-400 hover:bg-gray-800/40'}`}
                      onClick={() => jumpTo(w.start)}>
                      <span className="font-medium text-white">{w.text}</span>
                      <span className="font-mono">{formatMs(w.start)}</span>
                      <span className="font-mono">{formatMs(w.end)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
