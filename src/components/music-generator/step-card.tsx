'use client';

import { Check } from 'lucide-react';
import { StepOption } from '@/lib/music-generator-data';

interface StepCardProps {
    option: StepOption;
    isSelected: boolean;
    onSelect: () => void;
}

export function StepCard({ option, isSelected, onSelect }: StepCardProps) {
    return (
        <button
            onClick={onSelect}
            onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelect();
                }
            }}
            aria-pressed={isSelected}
            aria-label={`${isSelected ? 'Selecionado: ' : 'Selecionar '} ${option.label}, ${option.subtitle}`}
            className={`
        relative w-full p-6 rounded-lg border-2 transition-all duration-200
        flex flex-col items-center justify-center gap-3 min-h-[140px]
        ${isSelected
                    ? 'border-lime-400 bg-lime-400/10'
                    : 'border-gray-700 bg-gray-800/50 hover:border-gray-600 hover:bg-gray-800'
                }
      `}
        >
            {/* Checkmark overlay */}
            {isSelected && (
                <div className="absolute top-3 right-3 w-6 h-6 bg-lime-400 rounded-full flex items-center justify-center">
                    <Check className="w-4 h-4 text-black" strokeWidth={3} />
                </div>
            )}

            {/* Icon */}
            <div className="text-4xl">{option.icon}</div>

            {/* Label */}
            <div className="text-center">
                <div className="font-semibold text-white text-base mb-1">{option.label}</div>
                <div className="text-sm text-gray-400">{option.subtitle}</div>
            </div>
        </button>
    );
}
