'use client';

import { useState } from 'react';
import { useMusicGenerator } from '@/hooks/use-music-generator';
import { InstrumentBuilder } from '@/components/music-generator/instrument-builder';
import { PlanEditor } from '@/components/music-generator/plan-editor';
import { MusicPlayer } from '@/components/music-generator/music-player';
import { RefreshCw, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { Instrument } from '@/lib/types/instrument'; // Import the Instrument interface

export default function InstrumentStudioPage() {
    const {
        state,
        generatePlanWithInstruments,
        generateAudio,
        reset,
    } = useMusicGenerator();

    const [selectedDuration, setSelectedDuration] = useState(180);

    // 1. Show MusicPlayer if audio is ready
    if (state.audioUrl) {
        return (
            <div className="min-h-screen bg-gray-950 text-white pb-32 pt-12 px-6">
                <div className="max-w-7xl mx-auto">
                    <div className="mb-8">
                        <Link
                            href="/music-generator"
                            className="inline-flex items-center gap-2 text-gray-400 hover:text-white transition-colors mb-4"
                        >
                            <ArrowLeft className="w-4 h-4" />
                            Back to Wizard Mode
                        </Link>
                        <h1 className="text-3xl font-bold mb-2">🎵 Instrument Studio</h1>
                        <p className="text-gray-400">
                            Professional music composition with individual instrument control
                        </p>
                    </div>
                    <MusicPlayer audioUrl={state.audioUrl} onReset={reset} />
                </div>
            </div>
        );
    }

    // 2. Show PlanEditor if plan is ready
    if (state.compositionPlan) {
        return (
            <div className="min-h-screen bg-gray-950 text-white pb-32 pt-12 px-6">
                <div className="max-w-7xl mx-auto">
                    <div className="mb-8">
                        <Link
                            href="/music-generator"
                            className="inline-flex items-center gap-2 text-gray-400 hover:text-white transition-colors mb-4"
                        >
                            <ArrowLeft className="w-4 h-4" />
                            Back to Wizard Mode
                        </Link>
                        <h1 className="text-3xl font-bold mb-2">🎵 Instrument Studio</h1>
                        <p className="text-gray-400">
                            Review and refine your composition plan
                        </p>
                    </div>
                    <PlanEditor
                        plan={state.compositionPlan}
                        onGenerate={generateAudio}
                        isGenerating={state.isGeneratingAudio}
                    />
                </div>
            </div>
        );
    }

    // 3. Show Loading State if generating
    if (state.isGeneratingPlan) {
        return (
            <div className="min-h-screen bg-gray-950 flex flex-col items-center justify-center text-white">
                <RefreshCw className="w-16 h-16 animate-spin text-lime-400 mb-6" />
                <h2 className="text-3xl font-bold mb-3">Crafting Your Composition...</h2>
                <p className="text-gray-400 text-lg">
                    Arranging instruments and creating detailed plan
                </p>
                <div className="mt-8 max-w-md text-center">
                    <div className="text-sm text-gray-500 mb-2">Processing:</div>
                    <div className="space-y-2">
                        <div className="bg-gray-800 rounded-full h-2 overflow-hidden">
                            <div className="bg-lime-400 h-full w-1/3 rounded-full animate-pulse" />
                        </div>
                        <p className="text-xs text-gray-600">
                            Analyzing instrument layers and technical specifications...
                        </p>
                    </div>
                </div>
            </div>
        );
    }

    // 4. Show Instrument Builder (default view)
    const handleGenerateWithInstruments = async (instruments: Instrument[]) => {
        await generatePlanWithInstruments(instruments, selectedDuration);
    };

    return (
        <div className="min-h-screen bg-gray-950 text-white pb-32">
            <div className="max-w-7xl mx-auto px-6 py-12">
                {/* Header */}
                <div className="mb-12">
                    <Link
                        href="/music-generator"
                        className="inline-flex items-center gap-2 text-gray-400 hover:text-white transition-colors mb-6"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        Back to Wizard Mode
                    </Link>
                    <div className="flex items-center justify-between">
                        <div>
                            <div className="flex items-center gap-3 mb-4">
                                <span className="text-4xl">🎛️</span>
                                <h1 className="text-4xl font-bold">Instrument Studio</h1>
                            </div>
                            <p className="text-gray-400 text-lg">
                                Professional mode: Build your track with individual instrument control
                            </p>
                            <p className="text-gray-500 text-sm mt-2">
                                Inspired by professional DAW workflows (Ableton Live, Logic Pro)
                            </p>
                        </div>
                        <div className="text-right">
                            <label className="block text-sm text-gray-500 mb-2">Track Duration</label>
                            <select
                                value={selectedDuration}
                                onChange={(e) => setSelectedDuration(parseInt(e.target.value))}
                                className="bg-gray-800 border border-gray-700 text-white px-4 py-2 rounded-lg focus:border-lime-400 focus:outline-none"
                            >
                                <option value={30}>30 seconds</option>
                                <option value={60}>1 minute</option>
                                <option value={120}>2 minutes</option>
                                <option value={180}>3 minutes</option>
                                <option value={240}>4 minutes</option>
                                <option value={300}>5 minutes</option>
                            </select>
                        </div>
                    </div>
                </div>

                {/* Features Info */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-12">
                    <div className="bg-gray-900 p-4 rounded-lg border border-gray-800">
                        <div className="text-2xl mb-2">🎹</div>
                        <div className="font-bold text-white mb-1">Individual Control</div>
                        <div className="text-sm text-gray-400">
                            Select and configure each instrument layer individually
                        </div>
                    </div>
                    <div className="bg-gray-900 p-4 rounded-lg border border-gray-800">
                        <div className="text-2xl mb-2">🎚️</div>
                        <div className="font-bold text-white mb-1">Professional Templates</div>
                        <div className="text-sm text-gray-400">
                            Genre-specific templates based on real Ableton projects
                        </div>
                    </div>
                    <div className="bg-gray-900 p-4 rounded-lg border border-gray-800">
                        <div className="text-2xl mb-2">⚡</div>
                        <div className="font-bold text-white mb-1">Technical Details</div>
                        <div className="text-sm text-gray-400">
                            Processing chains, automation, and mixing notes
                        </div>
                    </div>
                </div>

                {/* Instrument Builder Component */}
                <InstrumentBuilder
                    onGenerateWithInstruments={handleGenerateWithInstruments}
                    isGenerating={state.isGeneratingPlan}
                />

                {/* Error Display */}
                {state.error && (
                    <div className="mt-8 p-4 bg-red-500/10 border border-red-500/50 rounded-lg text-red-400 text-center">
                        <div className="font-bold mb-2">Generation Error</div>
                        <div className="text-sm">{state.error}</div>
                    </div>
                )}
            </div>
        </div>
    );
}
