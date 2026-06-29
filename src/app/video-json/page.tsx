'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FileJson, Play, Download, RefreshCw, CheckCircle2, AlertCircle,
  Clock, Mic, Volume2, Film, Wand2, Copy, Check, Upload,
  ChevronDown, ChevronUp, Clapperboard, Music2, ArrowLeft,
} from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';
import type { VideoComposition, VideoScene, SceneAssetStatus, AssetStatus } from '@/lib/types/video-composition';

// ── Default composition loaded on first visit ─────────────────────────────────
const DEFAULT_JSON = `{
  "title": "Meu Projeto",
  "version": "1.0",
  "project_dir": "",
  "output": {
    "path": "",
    "resolution": "1920x1080",
    "fps": 24,
    "codec": "h264"
  },
  "scenes": [
    {
      "id": "cena1",
      "label": "Cena 1",
      "clip": "clips/cena1.mp4",
      "duration_ms": 5000,
      "tts": null,
      "sfx": {
        "prompt": "describe the sound here",
        "duration_ms": 5000
      },
      "overlay": null,
      "transition": "cut"
    }
  ],
  "global_audio": [
    {
      "id": "bgm",
      "type": "music",
      "source": "music/music.mp3",
      "volume": 0.3,
      "offset_ms": 0,
      "fade_out_ms": 2000
    }
  ]
}`;

// ── Helpers ───────────────────────────────────────────────────────────────────
function parseJson(text: string): { ok: true; data: VideoComposition } | { ok: false; error: string } {
  try {
    const data = JSON.parse(text) as VideoComposition;
    if (!Array.isArray(data.scenes)) return { ok: false, error: 'scenes deve ser um array' };
    return { ok: true, data };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

function statusColor(s: AssetStatus) {
  return s === 'ready'      ? 'bg-green-900/40 text-green-400'
       : s === 'generating' ? 'bg-violet-900/40 text-violet-400'
       : s === 'error'      ? 'bg-red-900/40 text-red-400'
       : 'bg-gray-800 text-gray-600';
}

function statusIcon(s: AssetStatus) {
  if (s === 'ready')      return <CheckCircle2 className="w-3 h-3" />;
  if (s === 'generating') return <RefreshCw className="w-3 h-3 animate-spin" />;
  if (s === 'error')      return <AlertCircle className="w-3 h-3" />;
  return <Clock className="w-3 h-3" />;
}

// ── Scene row ─────────────────────────────────────────────────────────────────
function SceneRow({
  scene, status, composition,
  onGenerateTts, onGenerateSfx,
}: {
  scene: VideoScene;
  status: SceneAssetStatus;
  composition: VideoComposition;
  onGenerateTts: () => void;
  onGenerateSfx: () => void;
}) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="bg-gray-900/50 border border-gray-800/60 rounded-xl overflow-hidden">
      {/* Header */}
      <div
        className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-gray-800/30 transition-colors"
        onClick={() => setExpanded(v => !v)}
      >
        <span className="w-6 h-6 rounded-full bg-gray-800 text-gray-400 text-xs font-bold flex items-center justify-center shrink-0">
          {scene.id.replace(/\D/g, '') || '?'}
        </span>
        <p className="text-sm text-gray-200 truncate flex-1 min-w-0">{scene.label}</p>
        <span className="text-xs text-gray-600 shrink-0">{(scene.duration_ms / 1000).toFixed(1)}s</span>

        {/* TTS badge */}
        {scene.tts && (
          <span className={`flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded font-medium ${statusColor(status.tts)}`}>
            <Mic className="w-2.5 h-2.5" />
            TTS
          </span>
        )}
        {/* SFX badge */}
        {scene.sfx && (
          <span className={`flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded font-medium ${statusColor(status.sfx)}`}>
            <Volume2 className="w-2.5 h-2.5" />
            SFX
          </span>
        )}

        {expanded ? <ChevronUp className="w-4 h-4 text-gray-600 shrink-0" /> : <ChevronDown className="w-4 h-4 text-gray-600 shrink-0" />}
      </div>

      {/* Body */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="overflow-hidden border-t border-gray-800/60"
          >
            <div className="px-4 pb-4 pt-3 space-y-3">
              {/* Clip */}
              <div>
                <p className="text-xs text-gray-500 mb-1">Clip</p>
                <code className="text-xs text-lime-400 font-mono">{scene.clip}</code>
              </div>

              {/* TTS */}
              {scene.tts && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-xs text-gray-500">TTS</p>
                    <div className="flex items-center gap-2">
                      {status.ttsUrl && (
                        <a href={status.ttsUrl} download={`tts-${scene.id}.mp3`}
                          className="text-[10px] text-lime-400 hover:underline flex items-center gap-1">
                          <Download className="w-3 h-3" /> baixar
                        </a>
                      )}
                      <button
                        onClick={e => { e.stopPropagation(); onGenerateTts(); }}
                        disabled={status.tts === 'generating'}
                        className="flex items-center gap-1 text-[10px] px-2 py-1 rounded bg-violet-900/50 text-violet-300 hover:bg-violet-800/60 disabled:opacity-50 transition-colors"
                      >
                        {status.tts === 'generating' ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Mic className="w-3 h-3" />}
                        {status.tts === 'generating' ? 'gerando...' : 'gerar'}
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-gray-300 italic">&ldquo;{scene.tts.text}&rdquo;</p>
                  <p className="text-[10px] text-gray-600 mt-0.5">voice: {scene.tts.voice_id}</p>
                  {status.ttsUrl && (
                    <audio controls src={status.ttsUrl} className="w-full h-8 mt-2 opacity-80" />
                  )}
                </div>
              )}

              {/* SFX */}
              {scene.sfx && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-xs text-gray-500">SFX</p>
                    <div className="flex items-center gap-2">
                      {status.sfxUrl && (
                        <a href={status.sfxUrl} download={`sfx-${scene.id}.mp3`}
                          className="text-[10px] text-lime-400 hover:underline flex items-center gap-1">
                          <Download className="w-3 h-3" /> baixar
                        </a>
                      )}
                      <button
                        onClick={e => { e.stopPropagation(); onGenerateSfx(); }}
                        disabled={status.sfx === 'generating'}
                        className="flex items-center gap-1 text-[10px] px-2 py-1 rounded bg-orange-900/50 text-orange-300 hover:bg-orange-800/60 disabled:opacity-50 transition-colors"
                      >
                        {status.sfx === 'generating' ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Volume2 className="w-3 h-3" />}
                        {status.sfx === 'generating' ? 'gerando...' : 'gerar'}
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-gray-400">{scene.sfx.prompt}</p>
                  {status.sfxUrl && (
                    <audio controls src={status.sfxUrl} className="w-full h-8 mt-2 opacity-80" />
                  )}
                </div>
              )}

              {/* Overlay */}
              {scene.overlay && (
                <div>
                  <p className="text-xs text-gray-500 mb-1">Overlay</p>
                  <p className="text-xs text-gray-300">&ldquo;{scene.overlay.text}&rdquo;</p>
                  <p className="text-[10px] text-gray-600">{scene.overlay.style} · {scene.overlay.position}</p>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function VideoJsonPage() {
  const [jsonText, setJsonText] = useState(DEFAULT_JSON);
  const [composition, setComposition] = useState<VideoComposition | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [sceneStatus, setSceneStatus] = useState<Record<string, SceneAssetStatus>>({});
  const [copied, setCopied] = useState(false);
  const [assembling, setAssembling] = useState(false);
  const [assembleResult, setAssembleResult] = useState<string | null>(null);
  const [assembleError, setAssembleError] = useState<string | null>(null);
  const [generatingAll, setGeneratingAll] = useState<'tts' | 'sfx' | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // Parse whenever jsonText changes (debounced 400ms)
  useEffect(() => {
    const t = setTimeout(() => {
      const result = parseJson(jsonText);
      if (result.ok) {
        setComposition(result.data);
        setParseError(null);
        // Init status map for new scenes
        setSceneStatus(prev => {
          const next = { ...prev };
          for (const s of result.data.scenes) {
            if (!next[s.id]) {
              next[s.id] = { sceneId: s.id, clip: 'pending', tts: 'pending', sfx: 'pending' };
            }
          }
          return next;
        });
      } else {
        setParseError(result.error);
      }
    }, 400);
    return () => clearTimeout(t);
  }, [jsonText]);

  const updateStatus = useCallback((sceneId: string, patch: Partial<SceneAssetStatus>) => {
    setSceneStatus(prev => ({ ...prev, [sceneId]: { ...prev[sceneId], ...patch } }));
  }, []);

  const generateTts = useCallback(async (scene: VideoScene, comp: VideoComposition) => {
    updateStatus(scene.id, { tts: 'generating' });
    try {
      const r = await fetch('/api/video-json/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scene, projectDir: comp.project_dir }),
      });
      if (!r.ok) {
        const err = await r.json();
        throw new Error(err.error ?? 'Erro desconhecido');
      }
      const blob = await r.blob();
      const url = URL.createObjectURL(blob);
      updateStatus(scene.id, { tts: 'ready', ttsUrl: url });
      toast.success(`TTS ${scene.label} pronto`);
    } catch (e) {
      updateStatus(scene.id, { tts: 'error', error: String(e) });
      toast.error(`TTS ${scene.label}: ${e}`);
    }
  }, [updateStatus]);

  const generateSfx = useCallback(async (scene: VideoScene, comp: VideoComposition) => {
    updateStatus(scene.id, { sfx: 'generating' });
    try {
      const r = await fetch('/api/video-json/sfx', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scene, projectDir: comp.project_dir }),
      });
      if (!r.ok) {
        const err = await r.json();
        throw new Error(err.error ?? 'Erro desconhecido');
      }
      const blob = await r.blob();
      const url = URL.createObjectURL(blob);
      updateStatus(scene.id, { sfx: 'ready', sfxUrl: url });
      toast.success(`SFX ${scene.label} pronto`);
    } catch (e) {
      updateStatus(scene.id, { sfx: 'error', error: String(e) });
      toast.error(`SFX ${scene.label}: ${e}`);
    }
  }, [updateStatus]);

  const generateAllTts = useCallback(async () => {
    if (!composition) return;
    setGeneratingAll('tts');
    const scenes = composition.scenes.filter(s => s.tts);
    await Promise.all(scenes.map(s => generateTts(s, composition)));
    setGeneratingAll(null);
    toast.success(`TTS gerado para ${scenes.length} cenas`);
  }, [composition, generateTts]);

  const generateAllSfx = useCallback(async () => {
    if (!composition) return;
    setGeneratingAll('sfx');
    const scenes = composition.scenes.filter(s => s.sfx);
    await Promise.all(scenes.map(s => generateSfx(s, composition)));
    setGeneratingAll(null);
    toast.success(`SFX gerado para ${scenes.length} cenas`);
  }, [composition, generateSfx]);

  const assemble = useCallback(async () => {
    if (!composition) return;
    setAssembling(true);
    setAssembleResult(null);
    setAssembleError(null);
    try {
      const r = await fetch('/api/video-json/assemble', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(composition),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error ?? 'Erro na montagem');
      setAssembleResult(`${data.output} · ${data.size_mb} MB · ${data.duration_s}s`);
      toast.success('Vídeo montado!');
    } catch (e) {
      setAssembleError(String(e));
      toast.error(`Montagem falhou: ${e}`);
    } finally {
      setAssembling(false);
    }
  }, [composition]);

  const copyJson = useCallback(() => {
    navigator.clipboard.writeText(jsonText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }, [jsonText]);

  const loadFile = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => { setJsonText(ev.target?.result as string ?? ''); };
    reader.readAsText(file);
  }, []);

  const downloadJson = useCallback(() => {
    const blob = new Blob([jsonText], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'video_composition.json'; a.click();
    URL.revokeObjectURL(url);
  }, [jsonText]);

  const totalDuration = composition ? composition.scenes.reduce((s, c) => s + c.duration_ms, 0) / 1000 : 0;
  const ttsCount = composition ? composition.scenes.filter(s => s.tts).length : 0;
  const sfxCount = composition ? composition.scenes.filter(s => s.sfx).length : 0;

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Top bar */}
      <div className="border-b border-gray-800/60 px-6 py-4 flex items-center gap-4">
        <Link href="/" className="text-gray-500 hover:text-gray-300 transition-colors">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <FileJson className="w-5 h-5 text-lime-400" />
        <h1 className="text-sm font-semibold text-gray-200">
          {composition?.title ?? 'Video JSON Composer'}
        </h1>
        {composition && (
          <span className="text-xs text-gray-600">
            {composition.scenes.length} cenas · {totalDuration.toFixed(1)}s
          </span>
        )}
        <div className="ml-auto flex items-center gap-2">
          <input ref={fileRef} type="file" accept=".json" className="hidden" onChange={loadFile} />
          <button onClick={() => fileRef.current?.click()}
            className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 transition-colors">
            <Upload className="w-3.5 h-3.5" /> Carregar JSON
          </button>
          <button onClick={downloadJson}
            className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 transition-colors">
            <Download className="w-3.5 h-3.5" /> Baixar JSON
          </button>
          <button onClick={copyJson}
            className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 transition-colors">
            {copied ? <Check className="w-3.5 h-3.5 text-lime-400" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copiado!' : 'Copiar'}
          </button>
        </div>
      </div>

      {/* Body — split */}
      <div className="flex h-[calc(100vh-57px)]">

        {/* LEFT — JSON editor */}
        <div className="flex flex-col w-[55%] border-r border-gray-800/60">
          <div className="flex items-center gap-2 px-4 py-2 border-b border-gray-800/40 bg-gray-950/50">
            <FileJson className="w-3.5 h-3.5 text-gray-600" />
            <span className="text-xs text-gray-500 font-mono">video_composition.json</span>
            {parseError
              ? <span className="ml-auto text-[10px] text-red-400 flex items-center gap-1"><AlertCircle className="w-3 h-3" />{parseError.slice(0, 60)}</span>
              : composition
              ? <span className="ml-auto text-[10px] text-green-500 flex items-center gap-1"><CheckCircle2 className="w-3 h-3" />JSON válido</span>
              : null}
          </div>
          <textarea
            className="flex-1 w-full bg-gray-950 text-gray-200 font-mono text-xs p-4 resize-none focus:outline-none leading-relaxed"
            spellCheck={false}
            value={jsonText}
            onChange={e => setJsonText(e.target.value)}
            placeholder="Cole ou edite o JSON da composição aqui..."
          />
        </div>

        {/* RIGHT — Scene panel */}
        <div className="flex flex-col w-[45%] overflow-hidden">

          {/* Action bar */}
          <div className="px-4 py-3 border-b border-gray-800/40 space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={generateAllTts}
                disabled={!composition || ttsCount === 0 || generatingAll === 'tts'}
                className="flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium bg-violet-900/50 text-violet-300 hover:bg-violet-800/60 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                {generatingAll === 'tts' ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Mic className="w-3.5 h-3.5" />}
                Gerar TTS ({ttsCount})
              </button>
              <button
                onClick={generateAllSfx}
                disabled={!composition || sfxCount === 0 || generatingAll === 'sfx'}
                className="flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium bg-orange-900/50 text-orange-300 hover:bg-orange-800/60 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                {generatingAll === 'sfx' ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Volume2 className="w-3.5 h-3.5" />}
                Gerar SFX ({sfxCount})
              </button>
            </div>

            <motion.button
              onClick={assemble}
              disabled={!composition || assembling}
              whileHover={composition && !assembling ? { scale: 1.01 } : {}}
              whileTap={composition && !assembling ? { scale: 0.99 } : {}}
              className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all
                ${!composition || assembling
                  ? 'bg-gray-800 text-gray-600 cursor-not-allowed'
                  : 'bg-lime-400 text-black hover:bg-lime-300 shadow-[0_0_16px_rgba(163,230,53,0.15)]'}`}
            >
              {assembling
                ? <><RefreshCw className="w-4 h-4 animate-spin" />Montando...</>
                : <><Clapperboard className="w-4 h-4" />Montar Vídeo</>}
            </motion.button>

            {/* Assemble result */}
            <AnimatePresence>
              {assembleResult && (
                <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg bg-green-900/30 border border-green-800/50 text-xs text-green-400">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span className="font-mono truncate">{assembleResult}</span>
                </motion.div>
              )}
              {assembleError && (
                <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}
                  className="flex items-start gap-2 px-3 py-2 rounded-lg bg-red-900/30 border border-red-800/50 text-xs text-red-400">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span className="font-mono break-all">{assembleError.slice(0, 200)}</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Global audio summary */}
          {composition?.global_audio?.length ? (
            <div className="px-4 py-2 border-b border-gray-800/40 flex items-center gap-2">
              <Music2 className="w-3.5 h-3.5 text-gray-600" />
              {composition.global_audio.map(t => (
                <span key={t.id} className="text-[10px] text-gray-500 font-mono">
                  {t.id} · vol {t.volume ?? 1} · {t.source.split('/').pop()}
                </span>
              ))}
            </div>
          ) : null}

          {/* Scene list */}
          <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2">
            {!composition && (
              <div className="flex flex-col items-center justify-center h-full gap-3 text-gray-700">
                <Film className="w-10 h-10" />
                <p className="text-sm">Edite o JSON ao lado para ver as cenas</p>
              </div>
            )}
            {parseError && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-red-900/20 border border-red-800/40 text-xs text-red-400">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span className="font-mono">{parseError}</span>
              </div>
            )}
            {composition?.scenes.map(scene => (
              <SceneRow
                key={scene.id}
                scene={scene}
                composition={composition}
                status={sceneStatus[scene.id] ?? { sceneId: scene.id, clip: 'pending', tts: 'pending', sfx: 'pending' }}
                onGenerateTts={() => generateTts(scene, composition)}
                onGenerateSfx={() => generateSfx(scene, composition)}
              />
            ))}
          </div>

          {/* Stats footer */}
          {composition && (
            <div className="px-4 py-3 border-t border-gray-800/40 flex items-center gap-4 text-[10px] text-gray-600">
              <span className="flex items-center gap-1"><Clapperboard className="w-3 h-3" />{composition.scenes.length} cenas</span>
              <span className="flex items-center gap-1"><Wand2 className="w-3 h-3" />{totalDuration.toFixed(1)}s total</span>
              <span className="flex items-center gap-1"><Mic className="w-3 h-3" />{ttsCount} TTS</span>
              <span className="flex items-center gap-1"><Volume2 className="w-3 h-3" />{sfxCount} SFX</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
