'use client';

import { RotateCcw } from 'lucide-react';
import { Step } from '@/lib/generator-data';

interface CharacterSummaryProps {
    selections: Record<string, string>;
    steps: Step[];
    onReset: () => void;
}

export function CharacterSummary({ selections, steps, onReset }: CharacterSummaryProps) {
    const selectedTags = Object.entries(selections)
        .map(([key, optionId]) => {
            const step = steps.find((s) => s.key === key);
            if (!step) return null;
            const option = step.options.find((o) => o.id === optionId);
            if (!option) return null;
            return {
                tag: option.tag,
                color: option.tagColor,
            };
        })
        .filter(Boolean) as { tag: string; color: string }[];

    if (selectedTags.length === 0) return null;

    return (
        <div className="fixed bottom-0 left-0 right-0 bg-gray-900 border-t border-gray-800 p-6 z-50">
            <div className="max-w-7xl mx-auto">
                <div className="flex items-center justify-between">
                    <div className="flex-1">
                        <h3 className="text-sm font-semibold text-gray-400 mb-3 uppercase tracking-wider">
                            Seu Personagem
                        </h3>
                        <div className="flex flex-wrap gap-2">
                            {selectedTags.map((item, index) => (
                                <span
                                    key={index}
                                    className={`px-3 py-1.5 rounded-full text-sm font-medium text-white ${item.color}`}
                                >
                                    {item.tag}
                                </span>
                            ))}
                        </div>
                    </div>
                    <button
                        onClick={onReset}
                        className="ml-6 flex items-center gap-2 px-4 py-2 text-sm text-gray-400 hover:text-white transition-colors"
                    >
                        <RotateCcw className="w-4 h-4" />
                        <span>Limpar e recomeçar</span>
                    </button>
                </div>
            </div>
        </div>
    );
}
