import { useState, useRef } from 'react';
import { Instrument } from '@/lib/types/instrument';
import { Section, Vocals, Metadata } from '@/lib/validation/music-api';
import { TOTAL_MUSIC_STEPS } from '@/lib/music-generator-data';
import { planCache } from '@/lib/client-cache';
import { MUSIC_GENERATION_CONFIG } from '@/lib/config';

export interface CompositionPlan {
    model_id: string;
    composition_plan: {
        positive_global_styles: string[];
        negative_global_styles: string[];
        sections: Section[];
        vocals?: Vocals;
        metadata?: Metadata;
    };
}

export interface MusicGeneratorState {
    currentStep: number;
    selections: {
        genre?: string;
        vibe?: string;
        bpm?: string;
        duration?: string;
        lyrics?: string;
        instrumental?: boolean;
    };
    compositionPlan?: CompositionPlan;
    audioUrl?: string;
    isGeneratingPlan: boolean;
    isGeneratingAudio: boolean;
    generationProgress: number;
    error?: string;
}

export function useMusicGenerator() {
    const [state, setState] = useState<MusicGeneratorState>({
        currentStep: 0,
        selections: {},
        compositionPlan: undefined,
        audioUrl: undefined,
        isGeneratingPlan: false,
        isGeneratingAudio: false,
        generationProgress: 0,
    });

    const setSelection = (stepKey: string, value: string | boolean) => {
        setState((prev) => ({
            ...prev,
            selections: {
                ...prev.selections,
                [stepKey]: value,
            },
        }));
    };

    const nextStep = () => {
        if (state.currentStep < TOTAL_MUSIC_STEPS) {
            setState((prev) => ({
                ...prev,
                currentStep: prev.currentStep + 1,
            }));
        }
    };

    const previousStep = () => {
        if (state.currentStep > 0) {
            setState((prev) => ({
                ...prev,
                currentStep: prev.currentStep - 1,
            }));
        }
    };

    const setStep = (step: number) => {
        if (step >= 0 && step <= TOTAL_MUSIC_STEPS) {
            setState((prev) => ({
                ...prev,
                currentStep: step,
            }));
        }
    };

    const reset = () => {
        setState({
            currentStep: 0,
            selections: {},
            compositionPlan: undefined,
            audioUrl: undefined,
            isGeneratingPlan: false,
            isGeneratingAudio: false,
            generationProgress: 0,
            error: undefined,
        });
    };

    const generatePlan = async (
        prompt: string,
        durationSeconds: number = MUSIC_GENERATION_CONFIG.DEFAULT_DURATION_SECONDS,
        options?: {
            selectionsSummary?: { genre?: string; vibe?: string; bpm?: string; duration?: string };
            lyrics?: string;
        }
    ) => {
        setState((prev) => ({ ...prev, isGeneratingPlan: true, error: undefined }));

        // 1. Check Cache
        const summary = options?.selectionsSummary || {};
        const cacheKey = `plan-${summary.genre}-${summary.vibe}-${summary.bpm}-${summary.duration}-${durationSeconds}`;

        const cachedPlan = planCache.get(cacheKey);
        if (cachedPlan) {
            setState((prev) => ({
                ...prev,
                compositionPlan: cachedPlan,
                isGeneratingPlan: false,
                error: undefined,
            }));
            return cachedPlan;
        }

        const totalMs = Math.max(
            MUSIC_GENERATION_CONFIG.MIN_DURATION_SECONDS * 1000,
            Math.min(durationSeconds * 1000, MUSIC_GENERATION_CONFIG.MAX_DURATION_SECONDS * 1000)
        );
        const sectionDurations = {
            intro: Math.floor(totalMs * 0.15),
            buildup: Math.floor(totalMs * 0.20),
            drop: Math.floor(totalMs * 0.35),
            breakdown: Math.floor(totalMs * 0.15),
            outro: totalMs - Math.floor(totalMs * 0.15) - Math.floor(totalMs * 0.20) - Math.floor(totalMs * 0.35) - Math.floor(totalMs * 0.15),
        };

        const positive_global_styles = [
            summary.genre?.toLowerCase(),
            summary.vibe?.toLowerCase(),
            'electronic',
            'minimal arrangement',
        ].filter(Boolean) as string[];

        const negative_global_styles = ['jazz', 'rock', 'metal', 'hip-hop', 'country'];

        const defaultLyrics = () => {
            const vibe = summary.vibe || "ambiental e hipnotica";
            const genre = summary.genre || "eletronica";
            return `[INTRO]
Pulso ${genre} ${vibe}, respiracoes curtas em neon

[VERSE 1]
Ritmo reduzido, liberdade tecnologica
Transcendencia na cadencia minima
Fios e circuitos sussurram futuro

[BUILD-UP]
Filtros abrindo, frequencia expande
Tensao cresce, graves respiram

[DROP]
Mantra sintetico, corpo e maquina alinham
Liberdade em 4/4, transe mecanico

[OUTRO]
Ecos metalicos, silencio luminoso`;
        };

        const vocals = {
            enabled: true,
            lyrics: options?.lyrics || defaultLyrics(),
            language: 'pt-BR',
        };

        const sections = [
            {
                section_name: 'Intro',
                positive_local_styles: ['ambient', 'sparse', 'atmospheric'],
                negative_local_styles: [],
                duration_ms: sectionDurations.intro,
                lines: [
                    'Pads etéreos e texturas granuladas em estéreo amplo',
                    'Kick filtrado e top loop sutil, sem bass forte',
                    'Automação de filtro abrindo levemente',
                ],
            },
            {
                section_name: 'Build-up',
                positive_local_styles: ['progressive', 'tension', 'riser'],
                negative_local_styles: [],
                duration_ms: sectionDurations.buildup,
                lines: [
                    'Hi-hats ganham presença, clap com pre-delay',
                    'Bass entra com sidechain suave, movimento em oitavas',
                    'FX de subida (riser) preparando o drop',
                ],
            },
            {
                section_name: 'Drop',
                positive_local_styles: ['energetic', 'driving', 'full arrangement'],
                negative_local_styles: [],
                duration_ms: sectionDurations.drop,
                lines: [
                    'Kick sólido em 4/4, bass rolling sincronizado',
                    'Synth principal com lead minimalista e delay ping-pong',
                    'Percussões metálicas criando groove hipnótico',
                ],
            },
            {
                section_name: 'Breakdown',
                positive_local_styles: ['ambient', 'stripped', 'contemplative'],
                negative_local_styles: [],
                duration_ms: sectionDurations.breakdown,
                lines: [
                    'Remoção de kick, foco em pads e voz processada',
                    'Reverb e delay aumentam espaço, filtro fecha graves',
                    'Transição suave para o retorno do groove',
                ],
            },
            {
                section_name: 'Outro',
                positive_local_styles: ['fading', 'dissolving', 'minimal'],
                negative_local_styles: [],
                duration_ms: sectionDurations.outro,
                lines: [
                    'Elementos se desfazem, volumes caem progressivamente',
                    'Tail de reverb longo em pads e vox',
                    'Final aberto para mixagem ou loop',
                ],
            },
        ];

        const plan = {
            model_id: 'music_v1',
            composition_plan: {
                positive_global_styles,
                negative_global_styles,
                sections,
                vocals,
                metadata: {
                    source_prompt_chars: prompt.length,
                    duration_seconds: durationSeconds,
                },
            },
        };

        // 2. Save to Cache
        planCache.set(cacheKey, plan);

        setState((prev) => ({
            ...prev,
            compositionPlan: plan,
            isGeneratingPlan: false,
            error: undefined,
        }));
        return plan;
    };

    const generateAudio = async (plan: CompositionPlan) => {
        if (!plan) {
            setState((prev) => ({ ...prev, error: 'Nenhum plano de composição disponível.' }));
            return null;
        }

        setState((prev) => ({ ...prev, isGeneratingAudio: true, generationProgress: 0, error: undefined }));

        // Simulate progress
        const progressInterval = setInterval(() => {
            setState((prev) => {
                if (!prev.isGeneratingAudio) return prev;
                const newProgress = prev.generationProgress + Math.random() * 15;
                return {
                    ...prev,
                    generationProgress: Math.min(newProgress, 90), // Cap at 90% until done
                };
            });
        }, 800);

        try {
            const response = await fetch('/api/music/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ composition_plan: plan.composition_plan || plan }),
            });

            clearInterval(progressInterval);

            if (!response.ok) {
                const message = `Falha ao gerar áudio (${response.status})`;
                setState((prev) => ({ ...prev, isGeneratingAudio: false, generationProgress: 0, error: message }));
                return null;
            }

            const blob = await response.blob();
            const audioUrl = URL.createObjectURL(blob);

            setState((prev) => ({
                ...prev,
                audioUrl,
                isGeneratingAudio: false,
                generationProgress: 100,
            }));

            return audioUrl;
        } catch (error: unknown) {
            clearInterval(progressInterval);
            setState((prev) => ({
                ...prev,
                isGeneratingAudio: false,
                generationProgress: 0,
                error: (error instanceof Error ? error.message : 'Erro ao gerar áudio'),
            }));
            return null;
        }
    };

    const generateQuickAudio = async (prompt: string, duration: number, instrumental: boolean) => {
        setState((prev) => ({ ...prev, isGeneratingAudio: true, generationProgress: 0, error: undefined }));

        // Simulate progress
        const progressInterval = setInterval(() => {
            setState((prev) => {
                if (!prev.isGeneratingAudio) return prev;
                const newProgress = prev.generationProgress + Math.random() * 20; // Faster progress for quick gen
                return {
                    ...prev,
                    generationProgress: Math.min(newProgress, 90),
                };
            });
        }, 500);

        try {
            const response = await fetch('/api/music/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    prompt,
                    duration_seconds: duration,
                    instrumental
                }),
            });

            clearInterval(progressInterval);

            if (!response.ok) {
                const message = `Falha ao gerar áudio rápido (${response.status})`;
                setState((prev) => ({ ...prev, isGeneratingAudio: false, generationProgress: 0, error: message }));
                return null;
            }

            const blob = await response.blob();
            const audioUrl = URL.createObjectURL(blob);

            setState((prev) => ({
                ...prev,
                audioUrl,
                isGeneratingAudio: false,
                generationProgress: 100,
            }));

            return audioUrl;
        } catch (error: unknown) {
            clearInterval(progressInterval);
            setState((prev) => ({
                ...prev,
                isGeneratingAudio: false,
                generationProgress: 0,
                error: (error instanceof Error ? error.message : 'Erro ao gerar áudio rápido'),
            }));
            return null;
        }
    };

    const hasSelection = (stepKey: string) => {
        if (stepKey === 'lyrics') return true; // Optional step
        return !!state.selections[stepKey as keyof typeof state.selections];
    };

    const getProgress = () => {
        const percentage = ((state.currentStep + 1) / TOTAL_MUSIC_STEPS) * 100;
        return Math.min(Math.max(Math.round(percentage), 0), 100);
    };

    // Generate JSON composition plan (ElevenLabs format)
    const generatePlanWithInstruments = async (instruments: Instrument[], duration: number = MUSIC_GENERATION_CONFIG.DEFAULT_DURATION_SECONDS) => {
        setState((prev) => ({ ...prev, isGeneratingPlan: true, error: undefined }));

        try {
            // Extract unique categories for global styles
            const categories = [...new Set(instruments.map(i => i.category))];
            const instrumentNames = instruments.map(i => i.name.toLowerCase());

            // Generate global styles based on instruments
            const positive_global_styles = [
                ...instrumentNames.slice(0, 3), // First 3 instrument names
                ...categories.map(c => c + ' music'),
            ];

            const negative_global_styles = [
                'jazz', 'rock', 'metal', 'hip-hop', 'country'
            ];

            // If lyrics are present, add vocal styles
            if (state.selections.lyrics) {
                positive_global_styles.push('vocals', 'lyrics', 'song');
            } else {
                negative_global_styles.push('vocals', 'singing', 'lyrics');
            }

            // Calculate section durations (proportional distribution)
            const totalMs = duration * 1000;
            const sectionDurations = {
                intro: Math.floor(totalMs * 0.15),
                buildup: Math.floor(totalMs * 0.20),
                drop: Math.floor(totalMs * 0.35),
                breakdown: Math.floor(totalMs * 0.15),
                outro: Math.floor(totalMs * 0.15),
            };

            // Generate sections with detailed lines per instrument
            const sections = [];

            // Helper to add vocals to sections
            const addVocals = (sectionName: string) => {
                if (!state.selections.lyrics) return [];

                // Simple logic to distribute lyrics based on section
                // In a real app, we would parse the lyrics structure
                if (sectionName === 'Intro' || sectionName === 'Outro') return [];

                return [`Vocals: ${sectionName} lyrics section`];
            };

            // INTRO
            const introInstruments = instruments.slice(0, Math.min(3, instruments.length));
            sections.push({
                section_name: 'Intro',
                positive_local_styles: ['ambient', 'atmospheric', 'sparse'],
                negative_local_styles: [],
                duration_ms: sectionDurations.intro,
                lines: [
                    ...introInstruments.map(inst =>
                        `${inst.name}: ${inst.description} - ${inst.technicalSpecs[0] || 'Subtle entrance'} - Volume ${inst.volume * 0.6}%`
                    ),
                    ...addVocals('Intro')
                ],
            });

            // BUILD-UP
            const buildupInstruments = instruments.slice(0, Math.min(5, instruments.length));
            sections.push({
                section_name: 'Build-up',
                positive_local_styles: ['progressive', 'building', 'tension'],
                negative_local_styles: [],
                duration_ms: sectionDurations.buildup,
                lines: [
                    ...buildupInstruments.map(inst =>
                        `${inst.name}: ${inst.processingChain[0] || inst.description} - ${inst.automationSuggestions[0] || 'Gradual increase'}`
                    ),
                    'Filter automation creating tension and anticipation',
                    'Layers adding progressively for energy buildup',
                    ...addVocals('Build-up')
                ],
            });

            // MAIN DROP
            sections.push({
                section_name: 'Main Drop',
                positive_local_styles: ['energetic', 'full arrangement', 'driving'],
                negative_local_styles: [],
                duration_ms: sectionDurations.drop,
                lines: [
                    ...instruments.map(inst => {
                        const specs = inst.technicalSpecs.slice(0, 2).join(' - ');
                        const processing = inst.processingChain[0] || '';
                        return `${inst.name} (Volume ${inst.volume}%): ${specs} | Processing: ${processing}`;
                    }),
                    'Full groove established with all active instruments',
                    'Rhythmic patterns creating hypnotic movement',
                    ...instruments.flatMap(inst =>
                        inst.customSpecs.map((spec: string) => `${inst.name} CUSTOM: ${spec}`)
                    ),
                    ...addVocals('Main Drop')
                ],
            });

            // BREAKDOWN
            const breakdownInstruments = instruments.filter(i =>
                i.category === 'melodic' || i.category === 'atmosphere' || i.category === 'vocal'
            );
            sections.push({
                section_name: 'Breakdown',
                positive_local_styles: ['ambient', 'stripped', 'contemplative'],
                negative_local_styles: [],
                duration_ms: sectionDurations.breakdown,
                lines: [
                    'Drums removed or heavily filtered',
                    ...breakdownInstruments.slice(0, 4).map(inst =>
                        `${inst.name}: ${inst.description} with extended reverb and delay`
                    ),
                    'Automation: Reverb wet increasing, creating spacious atmosphere',
                    'Focus on melodic and atmospheric elements',
                    ...addVocals('Breakdown')
                ],
            });

            // OUTRO
            const outroInstruments = instruments.slice(0, 2);
            sections.push({
                section_name: 'Outro',
                positive_local_styles: ['fading', 'ambient', 'dissolving'],
                negative_local_styles: [],
                duration_ms: sectionDurations.outro,
                lines: [
                    ...outroInstruments.map(inst =>
                        `${inst.name}: Gradual fade out with long reverb tail`
                    ),
                    'Progressive removal of elements',
                    'Textural remnants dissolving into silence',
                    'Smooth ending suitable for DJ mixing',
                    ...addVocals('Outro')
                ],
            });

            // Create final composition plan
            const compositionPlan: CompositionPlan = {
                model_id: 'music_v1',
                composition_plan: {
                    positive_global_styles,
                    negative_global_styles,
                    sections,
                    ...(state.selections.lyrics && {
                        vocals: {
                            enabled: true,
                            lyrics: state.selections.lyrics,
                            language: 'pt-BR',
                        }
                    })
                },
            };

            setState((prev) => ({ ...prev, compositionPlan, isGeneratingPlan: false }));
            return compositionPlan;
        } catch (error: unknown) {
            setState((prev) => ({
                ...prev,
                isGeneratingPlan: false,
                error: (error instanceof Error ? error.message : 'Erro ao gerar plano de composição com instrumentos'),
            }));
            return null;
        }
    };
    return {
        state,
        setSelection,
        nextStep,
        previousStep,
        setStep,
        reset,
        generatePlan,
        generatePlanWithInstruments,
        generateAudio,
        generateQuickAudio,
        hasSelection,
        getProgress,
    };
}
