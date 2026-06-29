'use client';

import { memo } from 'react';
import { genreTemplates, GenreTemplateId } from '@/lib/instrument-templates';

interface TemplateSelectorProps {
    selectedTemplate: GenreTemplateId | null;
    onSelect: (id: GenreTemplateId) => void;
}

export const TemplateSelector = memo(function TemplateSelector({
    selectedTemplate,
    onSelect,
}: TemplateSelectorProps) {
    return (
        <div className="mb-8">
            <h3 className="text-lg font-bold text-white mb-4">📋 Genre Templates</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {Object.entries(genreTemplates).map(([id, template]) => (
                    <button
                        key={id}
                        onClick={() => onSelect(id as GenreTemplateId)}
                        className={`p-4 rounded-lg border-2 transition-all text-left ${selectedTemplate === id
                            ? 'border-lime-400 bg-lime-400/10'
                            : 'border-gray-700 bg-gray-800 hover:border-gray-600'
                            }`}
                    >
                        <div className="flex items-center justify-between mb-2">
                            <div className="font-bold text-white">{template.name}</div>
                            <div className="text-sm text-gray-400">{template.bpm} BPM</div>
                        </div>
                        <div className="text-sm text-gray-400">{template.description}</div>
                        <div className="mt-3 flex flex-wrap gap-2">
                            {template.mixingPhilosophy.slice(0, 2).map((note, idx) => (
                                <span
                                    key={idx}
                                    className="text-xs bg-gray-700 px-2 py-1 rounded text-gray-300"
                                >
                                    {note}
                                </span>
                            ))}
                        </div>
                    </button>
                ))}
            </div>
        </div>
    );
});
