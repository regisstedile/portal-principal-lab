'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Brain, Search, ChevronRight, ChevronDown, FileText,
  Wand2, RefreshCw, Copy, Check, Download, ArrowLeft,
  BookOpen, Mic, Clock, AlertCircle, Film, Send, Globe, ExternalLink,
} from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';

// ── Types ──────────────────────────────────────────────────────────────────────
interface BrainFile {
  id: string;
  name: string;
  folder: string;
  size: number;
}

interface BrainFolder {
  name: string;
  files: BrainFile[];
}

interface Section {
  id: string;
  title: string;
  level: number;
  content: string;
  charCount: number;
}

// ── Settings ──────────────────────────────────────────────────────────────────
const LANGUAGES = [
  { value: 'ru', label: '🇷🇺 Russo' },
  { value: 'pt', label: '🇧🇷 Português' },
  { value: 'en', label: '🇺🇸 Inglês' },
  { value: 'es', label: '🇪🇸 Espanhol' },
];

const TONES = [
  { value: 'educational', label: 'Educacional' },
  { value: 'conversational', label: 'Conversacional' },
  { value: 'formal', label: 'Formal' },
];

const DURATIONS = [
  { value: '30s', label: '30s' },
  { value: '60s', label: '1 min' },
  { value: '2min', label: '2 min' },
  { value: '5min', label: '5 min' },
];

function safeProjectName(value: string) {
  const normalized = value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
  return normalized.replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'video-project';
}

// ── Folder Tree ───────────────────────────────────────────────────────────────
function FolderTree({
  folders, selectedFile, onSelect, query,
}: {
  folders: BrainFolder[];
  selectedFile: BrainFile | null;
  onSelect: (f: BrainFile) => void;
  query: string;
}) {
  const [open, setOpen] = useState<Set<string>>(new Set());

  const toggle = (name: string) =>
    setOpen(prev => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });

  const filtered = folders.map(f => ({
    ...f,
    files: query
      ? f.files.filter(file =>
          file.name.toLowerCase().includes(query.toLowerCase()) ||
          f.name.toLowerCase().includes(query.toLowerCase())
        )
      : f.files,
  })).filter(f => f.files.length > 0);

  return (
    <div className="space-y-1">
      {filtered.map(folder => (
        <div key={folder.name}>
          <button
            onClick={() => toggle(folder.name)}
            className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-gray-800/60 text-left transition-colors"
          >
            {query || open.has(folder.name)
              ? <ChevronDown className="w-3.5 h-3.5 text-gray-500 shrink-0" />
              : <ChevronRight className="w-3.5 h-3.5 text-gray-500 shrink-0" />}
            <span className="text-xs text-gray-400 truncate">{folder.name}</span>
            <span className="ml-auto text-[10px] text-gray-600">{folder.files.length}</span>
          </button>

          <AnimatePresence>
            {(query || open.has(folder.name)) && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.12 }}
                className="overflow-hidden ml-4 border-l border-gray-800/40 pl-2"
              >
                {folder.files.map(file => (
                  <button
                    key={file.id}
                    onClick={() => onSelect(file)}
                    className={`w-full text-left flex items-center gap-2 px-2 py-1 rounded-md text-xs transition-colors truncate
                      ${selectedFile?.id === file.id
                        ? 'bg-lime-900/40 text-lime-300'
                        : 'text-gray-500 hover:text-gray-300 hover:bg-gray-800/40'}`}
                  >
                    <FileText className="w-3 h-3 shrink-0" />
                    <span className="truncate">{file.name}</span>
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ))}
    </div>
  );
}

// ── Section Picker ────────────────────────────────────────────────────────────
function SectionPicker({
  sections, selectedId, onSelect,
}: {
  sections: Section[];
  selectedId: string | null;
  onSelect: (s: Section) => void;
}) {
  return (
    <div className="space-y-1">
      {sections.map(s => (
        <button
          key={s.id}
          onClick={() => onSelect(s)}
          className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-colors
            ${selectedId === s.id
              ? 'bg-violet-900/40 text-violet-300 border border-violet-700/40'
              : 'text-gray-400 hover:bg-gray-800/60 hover:text-gray-200'}`}
          style={{ paddingLeft: `${(s.level - 1) * 12 + 12}px` }}
        >
          <span className="font-medium">{s.title}</span>
          <span className="ml-2 text-[10px] text-gray-600">{s.charCount} chars</span>
        </button>
      ))}
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function SecondBrainPage() {
  const [folders, setFolders] = useState<BrainFolder[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [query, setQuery] = useState('');

  const [selectedFile, setSelectedFile] = useState<BrainFile | null>(null);
  const [sections, setSections] = useState<Section[]>([]);
  const [loadingFile, setLoadingFile] = useState(false);

  const [selectedSection, setSelectedSection] = useState<Section | null>(null);
  const [editedContent, setEditedContent] = useState('');

  // Settings
  const [language, setLanguage] = useState('ru');
  const [tone, setTone] = useState('educational');
  const [duration, setDuration] = useState('60s');

  // Web enrichment
  const [enrichWithWeb, setEnrichWithWeb] = useState(false);
  const [webQuery, setWebQuery] = useState('');
  const [webSources, setWebSources] = useState<{ title: string; link: string }[]>([]);
  const [webSearchFailed, setWebSearchFailed] = useState(false);

  // Output
  const [generating, setGenerating] = useState(false);
  const [script, setScript] = useState('');
  const [beats, setBeats] = useState<string[]>([]);
  const [wordCount, setWordCount] = useState(0);
  const [estDuration, setEstDuration] = useState(0);
  const [copied, setCopied] = useState(false);
  const [exporting, setExporting] = useState(false);
  const fileRequest = useRef<AbortController | null>(null);
  const generationRequest = useRef<AbortController | null>(null);

  // Load file list
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/second-brain/list', { signal: controller.signal })
      .then(async r => {
        const data = await r.json();
        if (!r.ok) throw new Error(data.error ?? 'Erro ao listar guias');
        setFolders(data.folders ?? []);
      })
      .catch(error => {
        if (error instanceof Error && error.name !== 'AbortError') toast.error(error.message);
      })
      .finally(() => setLoadingList(false));
    return () => controller.abort();
  }, []);

  // Load file
  const loadFile = useCallback(async (file: BrainFile) => {
    fileRequest.current?.abort();
    generationRequest.current?.abort();
    const controller = new AbortController();
    fileRequest.current = controller;
    setSelectedFile(file);
    setSections([]);
    setSelectedSection(null);
    setEditedContent('');
    setScript('');
    setBeats([]);
    setLoadingFile(true);
    try {
      const r = await fetch('/api/second-brain/file', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: file.id }),
        signal: controller.signal,
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error ?? 'Erro ao carregar arquivo');
      setSections(d.sections ?? []);
    } catch (error) {
      if (error instanceof Error && error.name !== 'AbortError') toast.error(error.message);
    } finally {
      if (fileRequest.current === controller) {
        fileRequest.current = null;
        setLoadingFile(false);
      }
    }
  }, []);

  const selectSection = useCallback((s: Section) => {
    generationRequest.current?.abort();
    setSelectedSection(s);
    setEditedContent(s.content);
    setScript('');
    setBeats([]);
  }, []);

  const generate = useCallback(async () => {
    if (!editedContent.trim()) return;
    generationRequest.current?.abort();
    const controller = new AbortController();
    generationRequest.current = controller;
    setGenerating(true);
    setScript('');
    setBeats([]);
    try {
      const r = await fetch('/api/second-brain/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: editedContent,
          language,
          tone,
          targetDuration: duration,
          enrichWithWeb,
          webQuery: webQuery.trim(),
        }),
        signal: controller.signal,
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error ?? 'Erro');
      setScript(d.script);
      setBeats(d.beats ?? []);
      setWordCount(d.wordCount ?? 0);
      setEstDuration(d.estimatedDuration ?? 0);
      setWebSources(d.webSources ?? []);
      setWebSearchFailed(d.webSearchFailed ?? false);
      toast.success(d.webSources?.length ? `Script gerado com ${d.webSources.length} fontes da web!` : 'Script gerado!');
    } catch (e) {
      if (e instanceof Error && e.name !== 'AbortError') toast.error(e.message);
    } finally {
      if (generationRequest.current === controller) {
        generationRequest.current = null;
        setGenerating(false);
      }
    }
  }, [editedContent, language, tone, duration, enrichWithWeb, webQuery]);

  const copyScript = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(script);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error('Nao foi possivel copiar o roteiro');
    }
  }, [script]);

  const exportToPipeline = useCallback(async () => {
    if (!script || !selectedFile) return;
    setExporting(true);
    try {
      const response = await fetch('/api/second-brain/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ script, name: selectedFile.name, language }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? 'Erro ao exportar');
      toast.success(`Exportado para o pipeline: ${data.fileName}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Erro ao exportar');
    } finally {
      setExporting(false);
    }
  }, [language, script, selectedFile]);

  const downloadTxt = useCallback(() => {
    const blob = new Blob([script], { type: 'text/plain; charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedFile?.name ?? 'script'}_${language}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Arquivo .txt baixado');
  }, [script, selectedFile, language]);

  const exportJson = useCallback(() => {
    if (!beats.length) return;
    const sceneDurations = beats.map(beat => Math.max(1000, Math.round((beat.split(/\s+/).length / 2.5) * 1000)));
    const projectName = safeProjectName(selectedFile?.name ?? 'script');
    let offsetMs = 0;
    const composition = {
      title: selectedFile?.name ?? 'Script',
      version: '1.0',
      project_dir: `data/video-projects/${projectName}`,
      output: { path: 'output/video.mp4', resolution: '1920x1080', fps: 24, codec: 'h264' },
      scenes: beats.map((beat, i) => ({
        id: `cena${i + 1}`,
        label: `Cena ${i + 1}`,
        clip: `clips/cena${i + 1}.mp4`,
        duration_ms: sceneDurations[i],
        tts: {
          text: beat,
          voice_id: 'pNInz6obpgDQGcFmaJgB',
          output_file: `audio/cena${i + 1}.mp3`,
        },
        sfx: null,
        overlay: null,
        transition: 'cut',
      })),
      global_audio: beats.map((_, i) => {
        const track = {
          id: `tts-cena${i + 1}`,
          type: 'tts',
          source: `audio/cena${i + 1}.mp3`,
          volume: 1,
          offset_ms: offsetMs,
        };
        offsetMs += sceneDurations[i];
        return track;
      }),
    };
    const blob = new Blob([JSON.stringify(composition, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedFile?.name ?? 'script'}_composition.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('JSON exportado para o Video JSON Composer');
  }, [beats, selectedFile]);

  return (
    <div className="min-h-screen bg-black text-white flex flex-col">
      {/* Top bar */}
      <div className="border-b border-gray-800/60 px-6 py-4 flex items-center gap-3 shrink-0">
        <Link href="/" className="text-gray-500 hover:text-gray-300 transition-colors">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <Brain className="w-5 h-5 text-lime-400" />
        <h1 className="text-sm font-semibold text-gray-200">Segundo Cérebro → Script de Vídeo</h1>
        <span className="text-xs text-gray-600">
          {loadingList ? '...' : `${folders.reduce((s, f) => s + f.files.length, 0)} guias`}
        </span>
      </div>

      {/* Body */}
      <div className="flex flex-1 overflow-hidden">

        {/* LEFT — File tree */}
        <div className="w-64 border-r border-gray-800/60 flex flex-col shrink-0">
          <div className="p-3 border-b border-gray-800/40">
            <div className="flex items-center gap-2 bg-gray-900 border border-gray-700/40 rounded-lg px-3 py-1.5">
              <Search className="w-3.5 h-3.5 text-gray-500 shrink-0" />
              <input
                className="flex-1 bg-transparent text-xs text-gray-300 outline-none placeholder:text-gray-600"
                placeholder="Buscar guias..."
                value={query}
                onChange={e => setQuery(e.target.value)}
              />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-2">
            {loadingList
              ? <div className="text-xs text-gray-600 p-4 text-center">Carregando...</div>
              : <FolderTree folders={folders} selectedFile={selectedFile} onSelect={loadFile} query={query} />}
          </div>
        </div>

        {/* CENTER — Sections + content */}
        <div className="flex-1 flex flex-col overflow-hidden border-r border-gray-800/60">
          {!selectedFile ? (
            <div className="flex flex-col items-center justify-center h-full gap-3 text-gray-700">
              <BookOpen className="w-12 h-12" />
              <p className="text-sm">Selecione um guia na lista</p>
            </div>
          ) : (
            <>
              {/* File header */}
              <div className="px-4 py-3 border-b border-gray-800/40 bg-gray-950/50 shrink-0">
                <p className="text-sm font-medium text-gray-200 truncate">{selectedFile.name}</p>
                <p className="text-[10px] text-gray-600 mt-0.5">{selectedFile.folder}</p>
              </div>

              {loadingFile ? (
                <div className="flex items-center justify-center flex-1">
                  <RefreshCw className="w-5 h-5 text-gray-600 animate-spin" />
                </div>
              ) : (
                <div className="flex flex-1 overflow-hidden">
                  {/* Sections list */}
                  <div className="w-56 border-r border-gray-800/40 overflow-y-auto p-2 shrink-0">
                    <p className="text-[10px] text-gray-600 px-2 py-1 mb-1">SEÇÕES</p>
                    <SectionPicker
                      sections={sections}
                      selectedId={selectedSection?.id ?? null}
                      onSelect={selectSection}
                    />
                  </div>

                  {/* Content editor */}
                  <div className="flex-1 flex flex-col overflow-hidden">
                    {selectedSection ? (
                      <>
                        <div className="px-3 py-2 border-b border-gray-800/40 flex items-center gap-2 shrink-0">
                          <span className="text-xs text-gray-400 font-medium">{selectedSection.title}</span>
                          <span className="text-[10px] text-gray-600 ml-auto">
                            {editedContent.split(/\s+/).length} palavras
                          </span>
                        </div>
                        <textarea
                          className="flex-1 bg-gray-950 text-xs text-gray-300 font-mono p-3 resize-none outline-none leading-relaxed"
                          value={editedContent}
                          onChange={e => setEditedContent(e.target.value)}
                          spellCheck={false}
                        />
                      </>
                    ) : (
                      <div className="flex items-center justify-center flex-1 text-gray-700 text-sm">
                        Selecione uma seção
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* RIGHT — Settings + output */}
        <div className="w-96 flex flex-col overflow-hidden shrink-0">

          {/* Settings bar */}
          <div className="p-4 border-b border-gray-800/40 space-y-3 shrink-0">
            <p className="text-xs font-medium text-gray-400">Configurações do Script</p>

            <div className="grid grid-cols-3 gap-2">
              {/* Language */}
              <div>
                <p className="text-[10px] text-gray-600 mb-1">Idioma</p>
                <select
                  value={language}
                  onChange={e => setLanguage(e.target.value)}
                  className="w-full bg-gray-900 border border-gray-700/40 rounded-lg px-2 py-1.5 text-xs text-gray-300 outline-none"
                >
                  {LANGUAGES.map(l => <option key={l.value} value={l.value}>{l.label}</option>)}
                </select>
              </div>

              {/* Tone */}
              <div>
                <p className="text-[10px] text-gray-600 mb-1">Tom</p>
                <select
                  value={tone}
                  onChange={e => setTone(e.target.value)}
                  className="w-full bg-gray-900 border border-gray-700/40 rounded-lg px-2 py-1.5 text-xs text-gray-300 outline-none"
                >
                  {TONES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </div>

              {/* Duration */}
              <div>
                <p className="text-[10px] text-gray-600 mb-1">Duração</p>
                <select
                  value={duration}
                  onChange={e => setDuration(e.target.value)}
                  className="w-full bg-gray-900 border border-gray-700/40 rounded-lg px-2 py-1.5 text-xs text-gray-300 outline-none"
                >
                  {DURATIONS.map(d => <option key={d.value} value={d.value}>{d.label}</option>)}
                </select>
              </div>
            </div>

            {/* Web enrichment toggle */}
            <div className="space-y-2">
              <button
                onClick={() => setEnrichWithWeb(v => !v)}
                className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg border text-xs transition-all ${
                  enrichWithWeb
                    ? 'bg-blue-950/40 border-blue-700/50 text-blue-300'
                    : 'bg-gray-900/60 border-gray-700/30 text-gray-500 hover:text-gray-400 hover:border-gray-600/50'
                }`}
              >
                <Globe className="w-3.5 h-3.5 shrink-0" />
                <span className="flex-1 text-left">Enriquecer com pesquisa web</span>
                {enrichWithWeb && webSearchFailed && script && (
                  <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0" aria-label="Pesquisa falhou; script gerado sem contexto web" />
                )}
                <span className={`w-8 h-4 rounded-full transition-colors relative ${enrichWithWeb ? 'bg-blue-500' : 'bg-gray-700'}`}>
                  <span className={`absolute top-0.5 w-3 h-3 rounded-full bg-white transition-all ${enrichWithWeb ? 'left-4' : 'left-0.5'}`} />
                </span>
              </button>
              {enrichWithWeb && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.15 }}
                >
                  <input
                    className="w-full bg-gray-900/60 border border-gray-700/30 rounded-lg px-3 py-1.5 text-xs text-gray-300 outline-none placeholder:text-gray-600 focus:border-blue-700/50"
                    placeholder="Termo de busca (opcional — usa o conteúdo se vazio)"
                    value={webQuery}
                    onChange={e => setWebQuery(e.target.value)}
                  />
                </motion.div>
              )}
            </div>

            <motion.button
              onClick={generate}
              disabled={!editedContent.trim() || generating}
              whileHover={editedContent && !generating ? { scale: 1.01 } : {}}
              whileTap={editedContent && !generating ? { scale: 0.99 } : {}}
              className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all
                ${!editedContent.trim() || generating
                  ? 'bg-gray-800 text-gray-600 cursor-not-allowed'
                  : 'bg-lime-400 text-black hover:bg-lime-300 shadow-[0_0_16px_rgba(163,230,53,0.15)]'}`}
            >
              {generating
                ? <><RefreshCw className="w-4 h-4 animate-spin" />Gerando...</>
                : <><Wand2 className="w-4 h-4" />Gerar Script</>}
            </motion.button>
          </div>

          {/* Output */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {!script && !generating && (
              <div className="flex flex-col items-center justify-center h-32 gap-2 text-gray-700">
                <Mic className="w-8 h-8" />
                <p className="text-xs">O script aparecerá aqui</p>
              </div>
            )}

            {script && (
              <>
                {/* Stats */}
                <div className="flex items-center gap-3 text-[10px] text-gray-500">
                  <span className="flex items-center gap-1">
                    <FileText className="w-3 h-3" />{wordCount} palavras
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />~{estDuration}s
                  </span>
                  <span className="flex items-center gap-1">
                    <Film className="w-3 h-3" />{beats.length} beats
                  </span>
                </div>

                {webSources.length > 0 && (
                  <div className="rounded-lg border border-sky-800/40 bg-sky-950/20 p-3">
                    <div className="mb-2 flex items-center gap-1.5 text-[10px] font-medium text-sky-400">
                      <Globe className="h-3 w-3" />FONTES DA WEB
                    </div>
                    <div className="space-y-1.5">
                      {webSources.map(source => (
                        <a
                          key={source.link}
                          href={source.link}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-start gap-1.5 text-xs text-sky-300 hover:text-sky-200"
                        >
                          <ExternalLink className="mt-0.5 h-3 w-3 shrink-0" />
                          <span className="line-clamp-2">{source.title}</span>
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {/* Action buttons */}
                <div className="grid grid-cols-4 gap-2">
                  <button
                    onClick={copyScript}
                    className="flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs bg-gray-800 hover:bg-gray-700 text-gray-300 transition-colors"
                  >
                    {copied ? <Check className="w-3 h-3 text-lime-400" /> : <Copy className="w-3 h-3" />}
                    {copied ? 'Copiado' : 'Copiar'}
                  </button>
                  <button
                    onClick={downloadTxt}
                    className="flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs bg-gray-800 hover:bg-gray-700 text-gray-300 transition-colors"
                  >
                    <Download className="w-3 h-3" />.txt
                  </button>
                  <button
                    onClick={exportJson}
                    className="flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs bg-violet-900/50 hover:bg-violet-800/60 text-violet-300 transition-colors"
                  >
                    <Film className="w-3 h-3" />JSON
                  </button>
                  <button
                    onClick={exportToPipeline}
                    disabled={exporting}
                    className="flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs bg-lime-900/50 hover:bg-lime-800/60 text-lime-300 disabled:opacity-50 transition-colors"
                  >
                    {exporting ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Send className="w-3 h-3" />}
                    Pipeline
                  </button>
                </div>

                {/* Beats */}
                <div className="space-y-2">
                  <p className="text-[10px] text-gray-600 font-medium">BEATS / CENAS</p>
                  {beats.map((beat, i) => (
                    <div key={i} className="bg-gray-900/60 border border-gray-800/50 rounded-lg p-3">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="w-5 h-5 rounded-full bg-gray-800 text-gray-500 text-[10px] font-bold flex items-center justify-center shrink-0">
                          {i + 1}
                        </span>
                        <span className="text-[10px] text-gray-600">
                          ~{Math.round(beat.split(/\s+/).length / 2.5)}s
                        </span>
                      </div>
                      <p className="text-xs text-gray-300 leading-relaxed">{beat}</p>
                    </div>
                  ))}
                </div>

                {/* Pipeline hint */}
                <div className="flex items-start gap-2 p-3 rounded-lg bg-lime-900/20 border border-lime-800/30 text-xs text-lime-400">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>
                    Use <strong>Pipeline</strong> para gravar diretamente em <code className="font-mono">kie-pipeline/input/</code>.
                    O <strong>JSON</strong> continua disponivel para o Video JSON Composer.
                  </span>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
