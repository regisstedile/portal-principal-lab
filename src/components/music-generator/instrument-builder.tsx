'use client';

import { useState, useCallback, useMemo } from 'react';
import { Settings, Wand2 } from 'lucide-react';
import { Instrument } from '@/lib/types/instrument';
import { SelectedInstrument } from '@/lib/types/instrument';
import {
    instrumentDatabase,
    InstrumentLayer,
    genreTemplates,
    GenreTemplateId,
} from '@/lib/instrument-templates';
import { TemplateSelector } from './template-selector';
import { InstrumentSelector } from './instrument-selector';
import { CompositionBuilder } from './composition-builder';

interface InstrumentBuilderProps {
    onGenerateWithInstruments: (instruments: Instrument[]) => void;
    isGenerating: boolean;
}

export function InstrumentBuilder({ onGenerateWithInstruments, isGenerating }: InstrumentBuilderProps) {
    const [selectedInstruments, setSelectedInstruments] = useState<SelectedInstrument[]>([]);
    const [expandedInstruments, setExpandedInstruments] = useState<string[]>([]);
    const [selectedTemplate, setSelectedTemplate] = useState<GenreTemplateId | null>(null);

    const toggleInstrument = useCallback((instrumentId: string) => {
        setExpandedInstruments(prev =>
            prev.includes(instrumentId)
                ? prev.filter(id => id !== instrumentId)
                : [...prev, instrumentId]
        );
    }, []);

    const addInstrument = useCallback((instrumentLayer: InstrumentLayer) => {
        const newInstrument: SelectedInstrument = {
            id: instrumentLayer.id,
            name: instrumentLayer.name,
            category: instrumentLayer.category,
            description: instrumentLayer.description,
            technicalSpecs: instrumentLayer.technicalSpecs,
            processingChain: instrumentLayer.processingChain,
            automationSuggestions: instrumentLayer.automationSuggestions,
            customSpecs: [],
            volume: 80,
            enabled: true,
        };
        setSelectedInstruments(prev => [...prev, newInstrument]);
    }, []);

    const removeInstrument = useCallback((index: number) => {
        setSelectedInstruments(prev => prev.filter((_, i) => i !== index));
    }, []);

    const updateInstrument = useCallback((index: number, updates: Partial<SelectedInstrument>) => {
        setSelectedInstruments(prev =>
            prev.map((inst, i) => (i === index ? { ...inst, ...updates } : inst))
        );
    }, []);

    const addCustomSpec = useCallback((index: number, spec: string) => {
        setSelectedInstruments(prev =>
            prev.map((inst, i) =>
                i === index ? { ...inst, customSpecs: [...inst.customSpecs, spec] } : inst
            )
        );
    }, []);

    const removeCustomSpec = useCallback((instrumentIndex: number, specIndex: number) => {
        setSelectedInstruments(prev =>
            prev.map((inst, i) =>
                i === instrumentIndex
                    ? { ...inst, customSpecs: inst.customSpecs.filter((_, si) => si !== specIndex) }
                    : inst
            )
        );
    }, []);

    const clearAll = useCallback(() => {
        setSelectedInstruments([]);
    }, []);

    const loadTemplate = useCallback((templateId: GenreTemplateId) => {
        setSelectedTemplate(templateId);
        const template = genreTemplates[templateId];

        const templateInstruments: SelectedInstrument[] = [];
        template.requiredGroups.forEach(group => {
            group.layers.forEach(layer => {
                templateInstruments.push({
                    id: layer.id,
                    name: layer.name,
                    category: layer.category,
                    description: layer.description,
                    technicalSpecs: layer.technicalSpecs,
                    processingChain: layer.processingChain,
                    automationSuggestions: layer.automationSuggestions,
                    enabled: true,
                    customSpecs: [],
                    volume: 80,
                });
            });
        });

        setSelectedInstruments(templateInstruments);
    }, []);

    const handleGenerate = useCallback(() => {
        const enabledInstruments = selectedInstruments.filter(inst => inst.enabled);
        const instrumentsForAPI: Instrument[] = enabledInstruments.map(({ enabled, ...instrument }) => {
            return {
                id: instrument.id,
                name: instrument.name,
                category: instrument.category,
                description: instrument.description,
                technicalSpecs: instrument.technicalSpecs,
                processingChain: instrument.processingChain,
                automationSuggestions: instrument.automationSuggestions,
                customSpecs: instrument.customSpecs,
                volume: instrument.volume,
            };
        });
        onGenerateWithInstruments(instrumentsForAPI);
    }, [selectedInstruments, onGenerateWithInstruments]);

    const selectedIds = useMemo(() => selectedInstruments.map(i => i.id), [selectedInstruments]);

    return (
        <div className="w-full max-w-7xl mx-auto bg-gray-950 rounded-xl p-6 border border-gray-800">
            {/* Header */}
            <div className="mb-8 pb-6 border-b border-gray-800">
                <h2 className="text-3xl font-bold text-white mb-2 flex items-center gap-3">
                    <span className="text-lime-400">🎛️</span>
                    Instrument Builder
                </h2>
                <p className="text-gray-400">
                    Create professional arrangements with individual instrument control
                </p>
            </div>

            <TemplateSelector
                selectedTemplate={selectedTemplate}
                onSelect={loadTemplate}
            />

            <InstrumentSelector
                groups={instrumentDatabase.groups}
                onAdd={addInstrument}
                selectedIds={selectedIds}
            />

            <CompositionBuilder
                instruments={selectedInstruments}
                expandedIds={expandedInstruments}
                onToggleExpand={toggleInstrument}
                onUpdate={updateInstrument}
                onRemove={removeInstrument}
                onAddSpec={addCustomSpec}
                onRemoveSpec={removeCustomSpec}
                onClearAll={clearAll}
            />

            {/* Generate Button */}
            {selectedInstruments.length > 0 && (
                <div className="flex justify-end pt-6 border-t border-gray-800">
                    <button
                        onClick={handleGenerate}
                        disabled={isGenerating || selectedInstruments.filter(i => i.enabled).length === 0}
                        className="flex items-center gap-3 px-8 py-4 bg-lime-400 hover:bg-lime-500 text-black font-bold rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-lime-400/20"
                    >
                        {isGenerating ? (
                            <>
                                <Settings className="w-6 h-6 animate-spin" />
                                <div className="text-left">
                                    <div className="text-sm font-normal">Crafting...</div>
                                    <div className="text-base">Generating Instruments</div>
                                </div>
                            </>
                        ) : (
                            <>
                                <Wand2 className="w-6 h-6" />
                                <div className="text-left">
                                    <div className="text-sm font-normal">Ready to Generate</div>
                                    <div className="text-base">
                                        Create with {selectedInstruments.filter(i => i.enabled).length}{' '}
                                        Instruments
                                    </div>
                                </div>
                            </>
                        )}
                    </button>
                </div>
            )}
        </div>
    );
}
