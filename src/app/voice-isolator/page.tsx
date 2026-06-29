'use client';

import { useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, Play, Pause, Download, RefreshCw, ArrowLeft, Mic, FileAudio } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';

function AudioPlayer({ url, label }: { url: string; label: string }) {
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);

  const toggle = () => {
    const a = ref.current;
    if (!a) return;
    playing ? (a.pause(), setPlaying(false)) : (a.play(), setPlaying(true));
  };

  return (
    <div className="bg-gray-800/60 border border-gray-700/50 rounded-xl p-4">
      <audio ref={ref} src={url}
        onTimeUpdate={() => { const a = ref.current; if (a?.duration) setProgress(a.currentTime / a.duration * 100); }}
        onEnded={() => { setPlaying(false); setProgress(0); }} />
      <p className="text-xs text-gray-400 mb-3">{label}</p>
      <div className="flex items-center gap-3">
        <button onClick={toggle}
          className="w-10 h-10 rounded-full bg-lime-400 text-black flex items-center justify-center hover:bg-lime-300 transition-colors">
          {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
        </button>
        <div className="flex-1 h-1.5 bg-gray-700 rounded-full overflow-hidden">
          <div className="h-full bg-lime-400 rounded-full transition-all" style={{ width: `${progress}%` }} />
        </div>
        <a href={url} download={`${label.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}.mp3`}
          className="p-1.5 text-gray-400 hover:text-lime-400 transition-colors"><Download className="w-4 h-4" /></a>
      </div>
    </div>
  );
}

export default function VoiceIsolatorPage() {
  const [file, setFile] = useState<File | null>(null);
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = (f: File) => {
    if (f.size > 500 * 1024 * 1024) { toast.error('Arquivo maior que 500MB'); return; }
    setFile(f);
    setOriginalUrl(URL.createObjectURL(f));
    setResultUrl(null);
  };

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  }, []);

  const isolate = async () => {
    if (!file) { toast.error('Selecione um arquivo'); return; }
    setLoading(true);
    setResultUrl(null);
    try {
      const form = new FormData();
      form.append('audio', file);
      const r = await fetch('/api/voice-isolator', { method: 'POST', body: form });
      if (!r.ok) {
        const err = await r.json();
        throw new Error(err.error ?? 'Erro na isolação');
      }
      const blob = await r.blob();
      setResultUrl(URL.createObjectURL(blob));
      toast.success('Voz isolada com sucesso!');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Erro');
    } finally {
      setLoading(false);
    }
  };

  const SUPPORTED = 'AAC, AIFF, OGG, MP3, WAV, FLAC, M4A · Vídeo: MP4, AVI, MKV, MOV';

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-gray-950 text-white pb-20">
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 right-10 w-80 h-80 bg-cyan-400/5 rounded-full blur-3xl" />
        <div className="absolute bottom-20 left-10 w-96 h-96 bg-teal-400/5 rounded-full blur-3xl" />
      </div>

      <div className="max-w-3xl mx-auto px-6 py-10 relative z-10">
        <div className="flex items-start justify-between mb-10">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="text-3xl">🎤</span>
              <h1 className="text-2xl md:text-3xl font-bold">
                Voice Isolator
                <span className="text-cyan-400"> ElevenLabs</span>
              </h1>
            </div>
            <p className="text-sm text-gray-500">Remove ruído, música e ambiente · entrega voz limpa · até 500MB / 1h</p>
          </div>
          <Link href="/" className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-300 transition-colors mt-1">
            <ArrowLeft className="w-3.5 h-3.5" />Home
          </Link>
        </div>

        {/* Upload zone */}
        <div
          onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={onDrop}
          onClick={() => inputRef.current?.click()}
          className={`border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-all mb-6
            ${isDragging ? 'border-cyan-400/70 bg-cyan-400/5' : file ? 'border-cyan-500/40 bg-cyan-500/5' : 'border-gray-700/60 bg-gray-900/40 hover:border-gray-600'}`}>
          <input ref={inputRef} type="file" accept="audio/*,video/*" className="hidden"
            onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
          {file ? (
            <div>
              <FileAudio className="w-10 h-10 text-cyan-400 mx-auto mb-3" />
              <p className="text-white font-medium">{file.name}</p>
              <p className="text-xs text-gray-500 mt-1">{(file.size / 1024 / 1024).toFixed(1)} MB · clique para trocar</p>
            </div>
          ) : (
            <div>
              <Upload className="w-10 h-10 text-gray-600 mx-auto mb-3" />
              <p className="text-gray-400 font-medium mb-1">Arraste o arquivo ou clique para selecionar</p>
              <p className="text-xs text-gray-600">{SUPPORTED}</p>
            </div>
          )}
        </div>

        {originalUrl && (
          <div className="mb-4">
            <AudioPlayer url={originalUrl} label="Original" />
          </div>
        )}

        <motion.button onClick={isolate} disabled={!file || loading}
          whileHover={file && !loading ? { scale: 1.02 } : {}} whileTap={file && !loading ? { scale: 0.98 } : {}}
          className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl font-semibold transition-all mb-6
            ${!file || loading ? 'bg-gray-700/50 text-gray-500 cursor-not-allowed' : 'bg-cyan-500 text-black hover:bg-cyan-400 shadow-[0_0_20px_rgba(6,182,212,0.3)]'}`}>
          {loading ? <><RefreshCw className="w-4 h-4 animate-spin" />Isolando voz...</> : <><Mic className="w-4 h-4" />Isolar Voz</>}
        </motion.button>

        <AnimatePresence>
          {resultUrl && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
              className="border border-cyan-500/30 rounded-2xl p-4 bg-cyan-500/5">
              <p className="text-xs text-cyan-400 mb-3 font-medium">✓ Voz isolada — ruído removido</p>
              <AudioPlayer url={resultUrl} label="Voz isolada" />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Info */}
        <div className="mt-8 grid grid-cols-3 gap-3 text-center">
          {[
            { label: 'Tamanho máx.', value: '500 MB' },
            { label: 'Duração máx.', value: '1 hora' },
            { label: 'Formatos', value: 'Áudio + Vídeo' },
          ].map(({ label, value }) => (
            <div key={label} className="bg-gray-900/40 border border-gray-800/50 rounded-xl p-3">
              <p className="text-lg font-bold text-cyan-400">{value}</p>
              <p className="text-xs text-gray-500 mt-0.5">{label}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
