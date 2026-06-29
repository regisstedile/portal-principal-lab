'use client';

import { useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { MusicGeneratorState, musicSteps } from '@/lib/music-generator-data';
import { useFocusTrap } from '@/hooks/use-focus-trap';

interface LyricsGeneratorModalProps {
    isOpen: boolean;
    onClose: () => void;
    onGenerate: (lyrics: string) => void;
    selections: MusicGeneratorState['selections'];
}

export function LyricsGeneratorModal({
    isOpen,
    onClose,
    onGenerate,
    selections,
}: LyricsGeneratorModalProps) {
    const [theme, setTheme] = useState('');
    const [isGenerating, setIsGenerating] = useState(false);

    const containerRef = useFocusTrap(isOpen, onClose);

    if (!isOpen) return null;

    // Get selected tags for context display
    const getSelectedTags = () => {
        const tags: { label: string; icon: string; color: string }[] = [];

        Object.entries(selections).forEach(([key, value]) => {
            if (!value || key === 'lyrics') return;
            const step = musicSteps.find(s => s.key === key);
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

        return tags.slice(0, 4); // Show first 4 tags
    };

    const handleGenerate = async () => {
        if (!theme.trim()) return;

        setIsGenerating(true);
        try {
            const response = await fetch('/api/music/lyrics', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    theme: theme.trim(),
                    selections,
                }),
            });

            if (!response.ok) throw new Error('Failed to generate lyrics');

            const data = await response.json();
            onGenerate(data.lyrics);
            onClose();
            setTheme('');
        } catch (error) {
            console.error('Error generating lyrics:', error);
            alert('Erro ao gerar letras. Tente novamente.');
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
            aria-labelledby="modal-title"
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
                        <h2 id="modal-title" className="text-xl font-bold text-white">Gerar Letras com IA</h2>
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
                    {/* Theme Input */}
                    <div>
                        <label className="block text-white font-semibold mb-2">
                            Sobre o que é a música?
                        </label>
                        <input
                            type="text"
                            value={theme}
                            onChange={(e) => setTheme(e.target.value)}
                            placeholder="Ex: amor e tecnologia, liberdade, superação..."
                            className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-lime-400 transition-colors"
                            autoFocus
                        />
                    </div>

                    {/* Music Context Tags */}
                    {tags.length > 0 && (
                        <div>
                            <label className="block text-gray-400 text-sm mb-2">
                                Contexto musical:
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

                    {/* Info */}
                    <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-4">
                        <p className="text-sm text-gray-300">
                            💡 <strong>Dica:</strong> A IA vai gerar letras estruturadas (versos, refrões)
                            baseadas no estilo musical, atmosfera e duração que você escolheu.
                        </p>
                    </div>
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
                        disabled={!theme.trim() || isGenerating}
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
                                Gerar Letras
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
}
