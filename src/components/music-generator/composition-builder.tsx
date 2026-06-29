'use client';

import { memo } from 'react';
import { Trash2, ChevronDown, ChevronUp, Plus, Settings } from 'lucide-react';
import { SelectedInstrument } from '@/lib/types/instrument';

interface CompositionBuilderProps {
    instruments: SelectedInstrument[];
    expandedIds: string[];
    onToggleExpand: (id: string) => void;
    onUpdate: (index: number, updates: Partial<SelectedInstrument>) => void;
    onRemove: (index: number) => void;
    onAddSpec: (index: number, spec: string) => void;
    onRemoveSpec: (instrumentIndex: number, specIndex: number) => void;
    onClearAll: () => void;
}

export const CompositionBuilder = memo(function CompositionBuilder({
    instruments,
    expandedIds,
    onToggleExpand,
    onUpdate,
    onRemove,
    onAddSpec,
    onRemoveSpec,
    onClearAll,
}: CompositionBuilderProps) {
    return (
        <div className="mb-8">
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-white">
                    🎚️ Your Composition ({instruments.length} instruments)
                </h3>
                {instruments.length > 0 && (
                    <button
                        onClick={onClearAll}
                        className="text-sm text-red-400 hover:text-red-300"
                    >
                        Clear All
                    </button>
                )}
            </div>

            {instruments.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                    <Settings className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>No instruments selected yet.</p>
                    <p className="text-sm mt-2">Choose a template or add instruments manually.</p>
                </div>
            ) : (
                <div className="space-y-3">
                    {instruments.map((instrument, index) => {
                        const isExpanded = expandedIds.includes(instrument.id + index);
                        return (
                            <div
                                key={instrument.id + index}
                                className={`bg-gray-900 rounded-lg border transition-all ${isExpanded ? 'border-gray-700' : 'border-gray-800'
                                    }`}
                            >
                                {/* Instrument Header */}
                                <div
                                    className="flex items-center gap-4 p-4 cursor-pointer"
                                    onClick={() => onToggleExpand(instrument.id + index)}
                                >
                                    <input
                                        type="checkbox"
                                        checked={instrument.enabled}
                                        onChange={(e) => {
                                            e.stopPropagation();
                                            onUpdate(index, { enabled: e.target.checked });
                                        }}
                                        className="w-5 h-5 rounded border-gray-600 bg-gray-800 text-lime-400 focus:ring-lime-400"
                                    />
                                    <div className="flex-1">
                                        <div className="font-bold text-white">{instrument.name}</div>
                                        <div className="text-sm text-gray-400">{instrument.description}</div>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <div className="flex items-center gap-2">
                                            <span className="text-sm text-gray-500">Vol:</span>
                                            <input
                                                type="range"
                                                min="0"
                                                max="100"
                                                value={instrument.volume}
                                                onChange={(e) => {
                                                    e.stopPropagation();
                                                    onUpdate(index, {
                                                        volume: parseInt(e.target.value),
                                                    });
                                                }}
                                                className="w-24 h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-lime-400"
                                            />
                                            <span className="text-sm text-gray-400 w-8">
                                                {instrument.volume}%
                                            </span>
                                        </div>
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                onRemove(index);
                                            }}
                                            className="p-2 text-gray-600 hover:text-red-500 transition-colors"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                        {isExpanded ? (
                                            <ChevronUp className="w-5 h-5 text-gray-500" />
                                        ) : (
                                            <ChevronDown className="w-5 h-5 text-gray-500" />
                                        )}
                                    </div>
                                </div>

                                {/* Instrument Details (Expanded) */}
                                {isExpanded && (
                                    <div className="p-6 pt-0 border-t border-gray-800 mt-2">
                                        {/* Technical Specs */}
                                        <div className="mb-4">
                                            <div className="text-sm font-bold text-gray-400 mb-2">
                                                Technical Specifications
                                            </div>
                                            <div className="space-y-1">
                                                {instrument.technicalSpecs.map((spec, idx) => (
                                                    <div
                                                        key={idx}
                                                        className="text-sm text-gray-300 flex items-start gap-2"
                                                    >
                                                        <span className="text-lime-400">•</span>
                                                        {spec}
                                                    </div>
                                                ))}
                                            </div>
                                        </div>

                                        {/* Processing Chain */}
                                        <div className="mb-4">
                                            <div className="text-sm font-bold text-gray-400 mb-2">
                                                Processing Chain
                                            </div>
                                            <div className="flex flex-wrap gap-2">
                                                {instrument.processingChain.map((process, idx) => (
                                                    <span
                                                        key={idx}
                                                        className="text-xs bg-gray-800 px-3 py-1 rounded border border-gray-700 text-gray-300"
                                                    >
                                                        {idx + 1}. {process}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>

                                        {/* Automation Suggestions */}
                                        <div className="mb-4">
                                            <div className="text-sm font-bold text-gray-400 mb-2">
                                                Automation Ideas
                                            </div>
                                            <div className="flex flex-wrap gap-2">
                                                {instrument.automationSuggestions.map((automation, idx) => (
                                                    <span
                                                        key={idx}
                                                        className="text-xs bg-purple-500/20 text-purple-400 px-2 py-1 rounded"
                                                    >
                                                        {automation}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>

                                        {/* Custom Specs */}
                                        <div>
                                            <div className="flex items-center justify-between mb-2">
                                                <div className="text-sm font-bold text-gray-400">
                                                    Custom Instructions
                                                </div>
                                                <button
                                                    onClick={() => {
                                                        const spec = prompt('Enter custom instruction:');
                                                        if (spec) onAddSpec(index, spec);
                                                    }}
                                                    className="text-xs text-lime-400 hover:text-lime-300 flex items-center gap-1"
                                                >
                                                    <Plus className="w-3 h-3" /> Add
                                                </button>
                                            </div>
                                            <div className="space-y-2">
                                                {instrument.customSpecs.map((spec, specIdx) => (
                                                    <div
                                                        key={specIdx}
                                                        className="flex items-center gap-2 bg-gray-800 px-3 py-2 rounded"
                                                    >
                                                        <span className="flex-1 text-sm text-gray-300">
                                                            {spec}
                                                        </span>
                                                        <button
                                                            onClick={() =>
                                                                onRemoveSpec(index, specIdx)
                                                            }
                                                            className="text-gray-600 hover:text-red-500"
                                                        >
                                                            <Trash2 className="w-3 h-3" />
                                                        </button>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
});
