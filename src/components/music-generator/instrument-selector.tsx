'use client';

import { memo } from 'react';
import { InstrumentGroup, InstrumentLayer } from '@/lib/instrument-templates';

interface InstrumentSelectorProps {
    groups: InstrumentGroup[];
    onAdd: (instrument: InstrumentLayer) => void;
    selectedIds: string[];
}

export const InstrumentSelector = memo(function InstrumentSelector({
    groups,
    onAdd,
    selectedIds,
}: InstrumentSelectorProps) {
    return (
        <div className="mb-8">
            <h3 className="text-lg font-bold text-white mb-4">🎹 Available Instruments</h3>
            <div className="space-y-6">
                {groups.map((group) => (
                    <div key={group.id} className="bg-gray-900 rounded-lg p-4 border border-gray-800">
                        <div className="flex items-center gap-3 mb-4">
                            <span className="text-2xl">{group.emoji}</span>
                            <h4 className="text-lg font-bold text-white">{group.name}</h4>
                            <span className="text-sm text-gray-500">({group.layers.length} instruments)</span>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                            {group.layers.map((instrument) => (
                                <button
                                    key={instrument.id}
                                    onClick={() => onAdd(instrument)}
                                    disabled={selectedIds.includes(instrument.id)}
                                    className="p-3 bg-gray-800 hover:bg-gray-700 rounded-lg border border-gray-700 hover:border-lime-400 transition-all disabled:opacity-50 disabled:cursor-not-allowed text-left"
                                >
                                    <div className="font-semibold text-white text-sm mb-1">
                                        {instrument.name}
                                    </div>
                                    <div className="text-xs text-gray-400 line-clamp-2">
                                        {instrument.description}
                                    </div>
                                    <div className="mt-2">
                                        <span className="text-xs bg-lime-400/20 text-lime-400 px-2 py-1 rounded">
                                            {instrument.category}
                                        </span>
                                    </div>
                                </button>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
});
