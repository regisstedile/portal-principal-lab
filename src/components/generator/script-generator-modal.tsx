'use client';

import { useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { GeneratorState, allSteps } from '@/lib/generator-data';
import { useFocusTrap } from '@/hooks/use-focus-trap';

interface ScriptGeneratorModalProps {
    isOpen: boolean;
    onClose: () => void;
    onGenerate: (script: string) => void;
    selections: GeneratorState['selections'];
}

export function ScriptGeneratorModal({
    isOpen,
    onClose,
    onGenerate,
    selections,
}: ScriptGeneratorModalProps) {
    const [context, setContext] = useState('');
    const [isGenerating, setIsGenerating] = useState(false);

    const containerRef = useFocusTrap(isOpen, onClose);

    if (!isOpen) return null;

    // Get selected tags for context display
    const getSelectedTags = () => {
        const tags: { label: string; icon: string; color: string }[] = [];

        Object.entries(selections).forEach(([key, value]) => {
            if (!value) return;
            const step = allSteps.find(s => s.key === key);
            if (!step) return;
            const option = step.options.find(o => o.id === value);
            if (option) {
                tags.push({
                    label: option.tag,
                    icon: option.icon,
                    color: option.tagColor,
                });
            }
        });

        return tags.slice(0, 3); // Show first 3 tags
    };

    const handleGenerate = async () => {
        if (!context.trim()) return;

        setIsGenerating(true);
        try {
            const response = await fetch('/api/script/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    context: context.trim(),
                    selections,
                }),
            });

            if (!response.ok) throw new Error('Failed to generate script');

            const data = await response.json();
            onGenerate(data.script);
            onClose();
            setContext('');
        } catch (error) {
            console.error('Error generating script:', error);
            alert('Erro ao gerar roteiro. Tente novamente.');
        } finally {
            setIsGenerating(false);
        }
    };

    const tags = getSelectedTags();

    return (
        <div
            className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="script-modal-title"
        >
            <div
                ref={containerRef}
                className="bg-gray-900 rounded-xl border border-gray-700 max-w-2xl w-full outline-none"
                tabIndex={-1}
            >
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-700">
                    <div className="flex items-center gap-3">
                        <Sparkles className="w-6 h-6 text-lime-400" />
                        <h2 id="script-modal-title" className="text-xl font-bold text-white">Gerar Roteiro com IA</h2>
                    </div>
                    <button
                        onClick={onClose}
                        className="text-gray-400 hover:text-white transition-colors"
                    >
                        <X className="w-6 h-6" />
                    </button>
                </div>

                {/* Content */}
                <div className="p-6 space-y-6">
                    {/* Context Input */}
                    <div>
                        <label className="block text-white font-semibold mb-2">
                            Sobre o que é o vídeo?
                        </label>
                        <input
                            type="text"
                            value={context}
                            onChange={(e) => setContext(e.target.value)}
                            placeholder="Digite a fala do seu avatar..."
                            className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-lime-400 transition-colors"
                            autoFocus
                        />
                    </div>

                    {/* Character Context Tags */}
                    {tags.length > 0 && (
                        <div>
                            <label className="block text-gray-400 text-sm mb-2">
                                Contexto do personagem:
                            </label>
                            <div className="flex flex-wrap gap-2">
                                {tags.map((tag, index) => (
                                    <span
                                        key={index}
                                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full ${tag.color} text-white text-sm font-medium`}
                                    >
                                        <span>{tag.icon}</span>
                                        <span>{tag.label}</span>
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-700">
                    <button
                        onClick={onClose}
                        className="px-6 py-2.5 rounded-lg border-2 border-gray-700 bg-gray-800 text-white font-semibold hover:border-gray-600 transition-colors"
                    >
                        Cancelar
                    </button>
                    <button
                        onClick={handleGenerate}
                        disabled={!context.trim() || isGenerating}
                        className="px-6 py-2.5 rounded-lg bg-lime-400 text-black font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-lime-500 transition-colors flex items-center gap-2"
                    >
                        {isGenerating ? (
                            <>
                                <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
                                Gerando...
                            </>
                        ) : (
                            <>
                                <Sparkles className="w-4 h-4" />
                                Gerar Roteiro
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
}
