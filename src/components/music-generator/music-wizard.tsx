'use client';

import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Copy, Check, Sparkles, Bookmark, Music2, ChevronDown, ChevronUp, Edit3, Database, Layers } from 'lucide-react';
import { toast } from 'sonner';
import { useMusicGenerator } from '@/hooks/use-music-generator';
import { useMusicLibrary } from '@/hooks/use-music-library';
import { musicSteps, TOTAL_MUSIC_STEPS } from '@/lib/music-generator-data';
import { StepCard } from './step-card';
import { ProgressBar } from '@/components/generator/progress-bar';
import { DynamicPlanEditor, DynamicMusicPlayer, DynamicLyricsGeneratorModal } from '@/components/dynamic-components';
import { generateMusicPrompt } from '@/lib/music-prompt';
import { PresetPanel } from './preset-panel';
import { LibraryPanel } from './library-panel';
import { QuickGen } from './quick-gen';
import type { GeneratorSelections } from '@/lib/types/music-generator';
import { LibraryTrack } from '@/lib/types/presets';

import { useSearchParams, useRouter } from 'next/navigation';

interface ProjectContext {
    suggested_bpm: number;
    suggested_key: string;
    total_duration_s: number;
    style_dna: { style_name: string; bpm: { average: number; min: number; max: number }; roles: { role: string; probability: number }[] } | null;
    midi_catalog: { total_files: number; top_keys: { key_full: string; n: number }[] } | null;
    sample_packs_by_genre: Record<string, string[]>;
    enriched_prompt: string;
}

export function MusicWizard() {
    const router = useRouter();
    const {
        state,
        setSelection,
        nextStep,
        previousStep,
        setStep,
        reset,
        hasSelection,
        getProgress,
        generatePlan,
        generateAudio,
        generateQuickAudio,
    } = useMusicGenerator();

    const { addTrack: addToLibrary } = useMusicLibrary();
    const searchParams = useSearchParams();

    useEffect(() => {
        if (state.error) {
            toast.error(state.error);
        }
    }, [state.error]);

    // Check for remix prompt in sessionStorage on mount
    useEffect(() => {
        const remixPrompt = sessionStorage.getItem('remixPrompt');
        if (remixPrompt) {
            // Enable quick mode and set the prompt
            setQuickMode(true);
            setCustomPrompt(remixPrompt);
            sessionStorage.removeItem('remixPrompt'); // Clean up after using
        }
    }, []);

    const [copied, setCopied] = useState(false);
    const [isLyricsModalOpen, setIsLyricsModalOpen] = useState(false);
    const [lyricsText, setLyricsText] = useState('');
    const [showPresets, setShowPresets] = useState(false);
    const [showLibrary, setShowLibrary] = useState(false);
    const [customPrompt, setCustomPrompt] = useState('');
    const [projectContext, setProjectContext] = useState<ProjectContext | null>(null);
    const [contextLoading, setContextLoading] = useState(true);
    const [showContext, setShowContext] = useState(false);
    const [contextApplied, setContextApplied] = useState(false);

    // Load project context from local data (MIDI catalog + samples + StyleDNA)
    useEffect(() => {
        fetch('/api/music/context')
            .then(r => r.ok ? r.json() : null)
            .then(data => { if (data) setProjectContext(data); })
            .catch(() => { /* context optional — don't block wizard */ })
            .finally(() => setContextLoading(false));
    }, []);

    // Handle URL params for Remix/Generate Similar
    useEffect(() => {
        const promptParam = searchParams.get('prompt');
        const genreParam = searchParams.get('genre');
        const vibeParam = searchParams.get('vibe');
        const bpmParam = searchParams.get('bpm');

        if (promptParam) {
            setCustomPrompt(promptParam);
            if (genreParam) setSelection('genre', genreParam);
            if (vibeParam) setSelection('vibe', vibeParam);
            if (bpmParam) setSelection('bpm', bpmParam);

            // Jump to last step (Prompt Review)
            setStep(musicSteps.length);
            toast.success('Prompt carregado da análise!');
        }
    }, [searchParams]);
    const [quickMode, setQuickMode] = useState(false);

    // Auto-save generated track to library
    useEffect(() => {
        if (state.audioUrl && !state.error) {
            const { genre, vibe, bpm, duration } = state.selections;
            const trackName = `Track ${new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
            const durationNum = typeof duration === 'string' ? parseInt(duration, 10) : duration || 180;

            addToLibrary(
                trackName,
                state.audioUrl,
                durationNum,
                { genre: genre || '', vibe: vibe || '', bpm: bpm || '' },
                { plan: state.compositionPlan ? JSON.stringify(state.compositionPlan) : undefined }
            );
        }
    }, [state.audioUrl]);

    const findLabel = (key: string, optionId?: string) => {
        if (!optionId) return 'Não selecionado';
        const step = musicSteps.find((s) => s.key === key);
        const option = step?.options.find((opt) => opt.id === optionId);
        return option?.label || optionId;
    };

    const handleLyricsChange = (text: string) => {
        setLyricsText(text);
        setSelection('lyrics', text);
    };

    const handleGenerateLyrics = (generatedLyrics: string) => {
        setLyricsText(generatedLyrics);
        setSelection('lyrics', generatedLyrics);
    };

    const countChars = (text: string) => text.length;

    // Load preset into wizard
    const handleLoadPreset = (preset: import('@/lib/types/music-generator').MusicPreset) => {
        setSelection('genre', preset.genre);
        setSelection('vibe', preset.vibe);
        setSelection('bpm', preset.bpm);
        setSelection('duration', preset.duration.toString());
        toast.success('Preset carregado! Continue no wizard.');
        setShowPresets(false);
    };

    // Play track from library
    const handlePlayLibraryTrack = (track: LibraryTrack) => {
        // This would ideally load the track into a player
        // For now, we'll just show a toast
        toast.success(`Reproduzindo: ${track.name}`);
        setShowLibrary(false);
    };

    // Se áudio já foi gerado, exibe player
    if (state.audioUrl) {
        return (
            <div className="min-h-screen bg-gray-950 text-white pb-32 pt-12 px-6">
                <div className="max-w-7xl mx-auto">
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        {/* Main Content */}
                        <div className="lg:col-span-2">
                            <div className="mb-8 flex items-center gap-3">
                                <span className="text-3xl">🎧</span>
                                <h1 className="text-2xl font-bold">Faixa gerada</h1>
                            </div>
                            <DynamicMusicPlayer audioUrl={state.audioUrl} onReset={reset} />
                        </div>

                        {/* Library Sidebar */}
                        <div className="lg:col-span-1">
                            <div className="bg-gray-900 rounded-xl p-4 border border-gray-800 sticky top-6">
                                <LibraryPanel onPlayTrack={handlePlayLibraryTrack} />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // Se já existe plano, mostra editor + ação de gerar áudio
    if (state.compositionPlan) {
        return (
            <div className="min-h-screen bg-gray-950 text-white pb-32 pt-12 px-6">
                <div className="max-w-5xl mx-auto">
                    <div className="mb-8 flex items-center gap-3">
                        <span className="text-3xl">📝</span>
                        <h1 className="text-2xl font-bold">Plano pronto (ElevenLabs)</h1>
                    </div>
                    <DynamicPlanEditor
                        plan={state.compositionPlan}
                        onGenerate={generateAudio}
                        isGenerating={state.isGeneratingAudio}
                        progress={state.generationProgress}
                    />
                    {state.error && (
                        <div className="mt-4 p-3 rounded-lg bg-red-500/10 border border-red-500/40 text-red-200 text-sm">
                            {state.error}
                        </div>
                    )}
                </div>
            </div>
        );
    }

    // Tela final: prompt gerado
    if (state.currentStep >= musicSteps.length) {
        const { genre, vibe, bpm, duration } = state.selections;

        const genreLabel = findLabel('genre', genre);
        const vibeLabel = findLabel('vibe', vibe);
        const bpmLabel = findLabel('bpm', bpm);
        const durationLabel = findLabel('duration', duration);

        const finalPrompt = customPrompt || generateMusicPrompt({
            genre: genre || '', // Pass ID for template lookup
            vibe: vibeLabel,
            bpm: bpmLabel,
            duration: durationLabel,
        });

        const handleCopy = () => {
            navigator.clipboard.writeText(finalPrompt);
            setCopied(true);
            toast.success('Prompt copiado para a área de transferência!');
            setTimeout(() => setCopied(false), 2000);
        };

        const handleGeneratePlan = async () => {
            const durationSeconds = duration ? parseInt(duration, 10) : 180;
            const lyrics = state.selections.lyrics || `[INTRO]
Batimentos mínimos, luzes frias em neon

[VERSE 1]
Liberdade tecnológica, passos no concreto
Transcendência em camadas, voz sussurrada no delay

[BUILD-UP]
Filtros abrindo, tensão no ar, graves respiram

[DROP]
Mantra sintético, corpo e máquina no mesmo pulso

[OUTRO]
Ecos metálicos dissolvem na penumbra`;

            const plan = await generatePlan(finalPrompt, durationSeconds || 180, {
                selectionsSummary: {
                    genre: genreLabel,
                    vibe: vibeLabel,
                    bpm: bpmLabel,
                    duration: durationLabel,
                },
                lyrics,
            });

            if (plan) {
                toast.success('Plano de composição gerado com sucesso!');
            }
        };

        const handleQuickGenerate = async () => {
            const durationSeconds = duration ? parseInt(duration, 10) : 180;
            const instrumental = state.selections.instrumental || false;
            const promptToUse = customPrompt || finalPrompt;

            const audioUrl = await generateQuickAudio(promptToUse, durationSeconds, instrumental);

            if (audioUrl) {
                toast.success('Áudio gerado com sucesso!');
            }
        };

        return (
            <div className="min-h-screen bg-gray-950 text-white pb-32 pt-12 px-6">
                <div className="max-w-4xl mx-auto">
                    <div className="mb-8 text-center">
                        <h2 className="text-3xl font-bold mb-2">🎧 Prompt Gerado!</h2>
                        <p className="text-gray-400">Copie ou envie direto para a ElevenLabs</p>
                    </div>

                    <div className="bg-gray-900 rounded-xl p-6 border border-gray-800 mb-6">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-lg font-bold">Prompt Final</h3>
                            <button
                                onClick={handleCopy}
                                className="flex items-center gap-2 px-4 py-2 bg-lime-400 text-black rounded-lg hover:bg-lime-500 transition-colors"
                            >
                                {copied ? (
                                    <>
                                        <Check className="w-4 h-4" />
                                        Copiado!
                                    </>
                                ) : (
                                    <>
                                        <Copy className="w-4 h-4" />
                                        Copiar
                                    </>
                                )}
                            </button>
                        </div>

                        <pre className="bg-black/50 p-4 rounded-lg overflow-x-auto text-sm text-gray-300 whitespace-pre-wrap font-mono">
                            {finalPrompt}
                        </pre>
                    </div>

                    <div className="bg-gray-900 rounded-xl p-6 border border-gray-800 mb-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <div className="text-sm text-gray-400 mb-1">Integrado</div>
                                <div className="text-lg font-bold flex items-center gap-2">
                                    <Sparkles className="w-4 h-4 text-lime-400" />
                                    ElevenLabs Music API
                                </div>
                            </div>
                        </div>
                        <div className="flex gap-3">
                            <button
                                onClick={handleQuickGenerate}
                                disabled={state.isGeneratingPlan || state.isGeneratingAudio}
                                className="px-4 py-2 rounded-lg bg-gray-800 text-white font-semibold hover:bg-gray-700 transition-colors disabled:opacity-60 disabled:cursor-not-allowed flex items-center gap-2"
                            >
                                {state.isGeneratingAudio ? (
                                    <>
                                        <span className="animate-spin">⏳</span>
                                        Gerando...
                                    </>
                                ) : (
                                    <>
                                        <span className="text-yellow-400">⚡</span>
                                        Rápido
                                    </>
                                )}
                            </button>
                            <button
                                onClick={handleGeneratePlan}
                                disabled={state.isGeneratingPlan || state.isGeneratingAudio}
                                className="px-4 py-2 rounded-lg bg-lime-400 text-black font-semibold hover:bg-lime-500 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                            >
                                {state.isGeneratingPlan ? 'Gerando plano...' : 'Gerar plano agora'}
                            </button>
                        </div>
                    </div>


                    <div className="bg-gray-900 rounded-xl p-6 border border-gray-800 mb-6">
                        <h3 className="text-lg font-bold mb-4">Suas Seleções</h3>
                        <div className="grid grid-cols-2 gap-4 text-sm">
                            <div>
                                <span className="text-gray-500">Gênero:</span>
                                <span className="ml-2 text-white font-medium">{genreLabel}</span>
                            </div>
                            <div>
                                <span className="text-gray-500">Atmosfera:</span>
                                <span className="ml-2 text-white font-medium">{vibeLabel}</span>
                            </div>
                            <div>
                                <span className="text-gray-500">BPM:</span>
                                <span className="ml-2 text-white font-medium">{bpmLabel}</span>
                            </div>
                            <div>
                                <span className="text-gray-500">Duração:</span>
                                <span className="ml-2 text-white font-medium">{durationLabel}</span>
                            </div>
                        </div>
                    </div>

                    <button
                        onClick={reset}
                        className="w-full px-6 py-3 bg-gray-800 text-white rounded-lg hover:bg-gray-700 transition-colors"
                    >
                        Criar Novo Prompt
                    </button>
                </div>
            </div >
        );
    }

    const currentStepData = musicSteps[state.currentStep];
    const isLyricsStep = currentStepData?.key === 'lyrics';
    const canProceed = currentStepData ? hasSelection(currentStepData.key) : false;
    const isLastStep = state.currentStep === musicSteps.length - 1;

    const handleSelectOption = (optionId: string) => {
        if (currentStepData) {
            setSelection(currentStepData.key, optionId);
        }
    };

    if (!currentStepData) return null;

    const currentSelection = state.selections[currentStepData.key as keyof typeof state.selections];

    return (
        <div className="min-h-screen bg-gray-950 text-white pb-32">
            <a
                href="#main-content"
                className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 bg-lime-400 text-black px-4 py-2 rounded-lg z-50 font-bold shadow-lg"
            >
                Pular para o conteúdo principal
            </a>
            <div id="main-content" className="max-w-7xl mx-auto px-6 py-12">
                {/* Header with Sidebar Toggles */}
                <div className="mb-12">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-3">
                            <span className="text-4xl">🎛️</span>
                            <h1 className="text-3xl font-bold">Gerador de Prompt - ElevenLabs Music</h1>
                        </div>
                        <div className="flex items-center gap-2">
                            <a
                                href="/music-generator/composer"
                                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                            >
                                <Sparkles className="w-4 h-4" />
                                Editor Avançado
                            </a>
                            <button
                                onClick={() => setShowPresets(!showPresets)}
                                className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${showPresets
                                    ? 'bg-lime-400 text-black'
                                    : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                                    }`}
                            >
                                <Bookmark className="w-4 h-4" />
                                Presets
                                {showPresets ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                            </button>
                            <button
                                onClick={() => setShowLibrary(!showLibrary)}
                                className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${showLibrary
                                    ? 'bg-lime-400 text-black'
                                    : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                                    }`}
                            >
                                <Music2 className="w-4 h-4" />
                                Biblioteca
                                {showLibrary ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                            </button>
                        </div>
                    </div>
                    <p className="text-gray-400">
                        Crie prompts profissionais para geração de música eletrônica
                    </p>
                </div>

                {/* Project Context Card */}
                {!contextLoading && (
                    <div className={`mb-6 rounded-xl border transition-colors ${projectContext ? 'bg-gray-900 border-indigo-500/40' : 'bg-gray-900/50 border-gray-800'}`}>
                        <button
                            onClick={() => setShowContext(!showContext)}
                            className="w-full flex items-center justify-between p-4 text-left"
                        >
                            <div className="flex items-center gap-2">
                                <Database className="w-4 h-4 text-indigo-400" />
                                <span className="font-semibold text-white text-sm">Contexto do Projeto</span>
                                {projectContext && !contextApplied && (
                                    <span className="text-xs px-2 py-0.5 bg-indigo-500/20 text-indigo-300 rounded-full">
                                        {projectContext.suggested_key} · {projectContext.suggested_bpm} BPM · {projectContext.midi_catalog?.total_files?.toLocaleString()} MIDIs
                                    </span>
                                )}
                                {contextApplied && (
                                    <span className="text-xs px-2 py-0.5 bg-lime-400/20 text-lime-300 rounded-full">
                                        Contexto aplicado no prompt
                                    </span>
                                )}
                                {!projectContext && (
                                    <span className="text-xs text-gray-500">dados não disponíveis</span>
                                )}
                            </div>
                            {showContext ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
                        </button>

                        {showContext && projectContext && (
                            <div className="px-4 pb-4 border-t border-gray-800">
                                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-4 mb-4">
                                    <div className="bg-black/30 rounded-lg p-3">
                                        <div className="text-xs text-gray-500 mb-1">Tonalidade</div>
                                        <div className="font-bold text-indigo-300">{projectContext.suggested_key}</div>
                                        <div className="text-xs text-gray-600">StyleDNA + MIDI</div>
                                    </div>
                                    <div className="bg-black/30 rounded-lg p-3">
                                        <div className="text-xs text-gray-500 mb-1">BPM</div>
                                        <div className="font-bold text-indigo-300">{projectContext.suggested_bpm}</div>
                                        <div className="text-xs text-gray-600">{projectContext.style_dna?.bpm ? `${projectContext.style_dna.bpm.min}–${projectContext.style_dna.bpm.max}` : 'estimado'}</div>
                                    </div>
                                    <div className="bg-black/30 rounded-lg p-3">
                                        <div className="text-xs text-gray-500 mb-1">MIDIs disponíveis</div>
                                        <div className="font-bold text-indigo-300">{projectContext.midi_catalog?.total_files?.toLocaleString()}</div>
                                        <div className="text-xs text-gray-600">catálogo local</div>
                                    </div>
                                    <div className="bg-black/30 rounded-lg p-3">
                                        <div className="text-xs text-gray-500 mb-1">Duração</div>
                                        <div className="font-bold text-indigo-300">{projectContext.total_duration_s}s</div>
                                        <div className="text-xs text-gray-600">5 seções</div>
                                    </div>
                                </div>

                                {projectContext.style_dna?.roles && (
                                    <div className="mb-3">
                                        <div className="text-xs text-gray-500 mb-2">Roles detectados (StyleDNA)</div>
                                        <div className="flex flex-wrap gap-1.5">
                                            {projectContext.style_dna.roles.map(r => (
                                                <span key={r.role} className="text-xs px-2 py-0.5 bg-indigo-900/40 text-indigo-200 rounded-full border border-indigo-700/30">
                                                    {r.role} {Math.round(r.probability * 100)}%
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {Object.keys(projectContext.sample_packs_by_genre).length > 0 && (
                                    <div className="mb-4">
                                        <div className="text-xs text-gray-500 mb-2">Sample packs por gênero</div>
                                        <div className="space-y-1">
                                            {Object.entries(projectContext.sample_packs_by_genre).map(([genre, packs]) => (
                                                <div key={genre} className="flex gap-2 text-xs">
                                                    <span className="text-gray-400 w-32 shrink-0">{genre}</span>
                                                    <span className="text-gray-600">{(packs as string[]).slice(0, 3).join(', ')}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                <button
                                    onClick={() => {
                                        setCustomPrompt(projectContext.enriched_prompt);
                                        setContextApplied(true);
                                        setQuickMode(true);
                                        setShowContext(false);
                                        toast.success('Contexto do projeto aplicado no prompt!');
                                    }}
                                    className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors text-sm font-semibold"
                                >
                                    <Layers className="w-4 h-4" />
                                    Aplicar contexto no prompt
                                    <ChevronRight className="w-4 h-4" />
                                </button>
                            </div>
                        )}
                    </div>
                )}

                {/* Quick Gen Mode Toggle */}
                <div className="mb-6 bg-gray-900 rounded-xl p-4 border border-gray-800">
                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="font-semibold text-white flex items-center gap-2">
                                <Sparkles className="w-4 h-4 text-lime-400" />
                                Modo Rápido
                            </h3>
                            <p className="text-sm text-gray-400">
                                Gere música diretamente de um texto (pule o assistente)
                            </p>
                        </div>
                        <div className="flex items-center gap-3">
                            <span className={`text-sm ${!quickMode ? 'text-lime-400 font-medium' : 'text-gray-500'}`}>Assistente</span>
                            <button
                                onClick={() => setQuickMode(!quickMode)}
                                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${quickMode ? 'bg-lime-400' : 'bg-gray-600'
                                    }`}
                            >
                                <span
                                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${quickMode ? 'translate-x-6' : 'translate-x-1'
                                        }`}
                                />
                            </button>
                            <span className={`text-sm ${quickMode ? 'text-lime-400 font-medium' : 'text-gray-500'}`}>Rápido</span>
                        </div>
                    </div>
                </div>

                {/* Conditional rendering: Quick Mode or Wizard */}
                {quickMode ? (
                    // Quick Gen Mode UI
                    <div className="mb-12">
                        <QuickGen
                            customPrompt={customPrompt}
                            onCustomPromptChange={setCustomPrompt}
                        />
                    </div>
                ) : (
                    // Regular Wizard UI
                    <>
                        {/* Collapsible Panels */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-8">
                            {/* Presets Panel */}
                            {showPresets && (
                                <div className="bg-gray-900 rounded-xl p-4 border border-gray-800 animate-in slide-in-from-top duration-300">
                                    <PresetPanel
                                        currentSelections={{
                                            genre: state.selections.genre || '',
                                            vibe: state.selections.vibe || '',
                                            bpm: state.selections.bpm || '',
                                            duration: typeof state.selections.duration === 'string'
                                                ? parseInt(state.selections.duration, 10)
                                                : state.selections.duration || 180
                                        }}
                                        onLoadPreset={handleLoadPreset}
                                    />
                                </div>
                            )}

                            {/* Library Panel */}
                            {showLibrary && (
                                <div className="bg-gray-900 rounded-xl p-4 border border-gray-800 animate-in slide-in-from-top duration-300">
                                    <LibraryPanel onPlayTrack={handlePlayLibraryTrack} />
                                </div>
                            )}
                        </div>

                        {/* Progress Bar */}
                        <ProgressBar
                            currentStep={state.currentStep}
                            totalSteps={TOTAL_MUSIC_STEPS}
                            percentage={getProgress()}
                        />

                        {/* Current Step */}
                        <div className="mb-12">
                            <div className="flex items-center gap-3 mb-3">
                                <span className="text-3xl">{currentStepData.icon}</span>
                                <h2 className="text-2xl font-bold">{currentStepData.title}</h2>
                            </div>
                            <p className="text-gray-400 text-lg">{currentStepData.question}</p>
                        </div>
                    </>
                )}

                {!quickMode && ( // Only show step content in wizard mode
                    <>
                        {/* Step Content */}
                        {isLyricsStep ? (
                            <div className="mb-12 space-y-4">
                                <div className="flex items-center justify-between mb-4">
                                    <div className="flex items-center gap-2">
                                        <input
                                            type="checkbox"
                                            id="instrumental-mode"
                                            checked={state.selections.instrumental || false}
                                            onChange={(e) => setSelection('instrumental', e.target.checked)}
                                            className="w-5 h-5 rounded border-gray-700 bg-gray-900 text-lime-400 focus:ring-lime-400 focus:ring-offset-gray-950"
                                        />
                                        <label htmlFor="instrumental-mode" className="text-white font-medium cursor-pointer select-none">
                                            Modo Instrumental (Sem Voz)
                                        </label>
                                    </div>

                                    {!state.selections.instrumental && (
                                        <button
                                            onClick={() => setIsLyricsModalOpen(true)}
                                            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-lime-400 text-black font-semibold hover:bg-lime-500 transition-colors"
                                        >
                                            <Sparkles className="w-4 h-4" />
                                            Gerar Letras com IA
                                        </button>
                                    )}
                                </div>

                                {!state.selections.instrumental && (
                                    <textarea
                                        value={lyricsText}
                                        onChange={(e) => handleLyricsChange(e.target.value)}
                                        placeholder="Digite as letras ou tema da música... Ou clique em 'Gerar Letras com IA' para criar automaticamente."
                                        className="w-full h-64 px-6 py-4 bg-gray-900 border-2 border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-lime-400 transition-colors resize-none font-mono"
                                    />
                                )}

                                {state.selections.instrumental && (
                                    <div className="w-full h-64 px-6 py-4 bg-gray-900/50 border-2 border-dashed border-gray-800 rounded-lg flex flex-col items-center justify-center text-gray-500">
                                        <Music2 className="w-12 h-12 mb-4 opacity-50" />
                                        <p>Modo instrumental ativado.</p>
                                        <p className="text-sm">A música será gerada sem vocais.</p>
                                    </div>
                                )}

                                <div className="flex items-center justify-between">
                                    <p className="text-sm text-gray-400">
                                        {state.selections.instrumental
                                            ? '💡 Desmarque para adicionar letras'
                                            : '💡 Opcional: Deixe em branco para música instrumental'}
                                    </p>
                                    {!state.selections.instrumental && (
                                        <div className="text-sm font-medium text-gray-400">
                                            {countChars(lyricsText)} caracteres
                                        </div>
                                    )}
                                </div>
                            </div>
                        ) : (
                            /* Regular Step - Options Grid */
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-12">
                                {currentStepData.options.map((option) => (
                                    <StepCard
                                        key={option.id}
                                        option={option}
                                        isSelected={currentSelection === option.id}
                                        onSelect={() => handleSelectOption(option.id)}
                                    />
                                ))}
                            </div>
                        )}

                        {/* Navigation */}
                        <div className="flex items-center justify-between">
                            <button
                                onClick={previousStep}
                                disabled={state.currentStep === 0}
                                className="flex items-center gap-2 px-6 py-3 rounded-lg border-2 border-gray-700 bg-gray-800 text-white font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:border-gray-600 transition-colors"
                            >
                                <ChevronLeft className="w-5 h-5" />
                                Anterior
                            </button>

                            <button
                                onClick={nextStep}
                                disabled={!canProceed}
                                className="flex items-center gap-2 px-6 py-3 rounded-lg bg-lime-400 text-black font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-lime-500 transition-colors"
                            >
                                {isLastStep ? 'Gerar Prompt' : 'Próximo'}
                                <ChevronRight className="w-5 h-5" />
                            </button>
                        </div>
                    </>
                )}
            </div>

            <DynamicLyricsGeneratorModal
                isOpen={isLyricsModalOpen}
                onClose={() => setIsLyricsModalOpen(false)}
                onGenerate={handleGenerateLyrics}
                selections={state.selections}
            />
        </div>
    );
}
