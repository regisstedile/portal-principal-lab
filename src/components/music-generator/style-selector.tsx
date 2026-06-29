'use client';

import { useState } from 'react';
import { musicSteps } from '@/lib/music-generator-data';
import { Search, Music, Sparkles, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import * as Dialog from '@radix-ui/react-dialog';

interface StyleSelectorProps {
    onSelect: (style: string) => void;
    trigger?: React.ReactNode;
    variant?: 'positive' | 'negative';
}

export function StyleSelector({ onSelect, trigger, variant = 'positive' }: StyleSelectorProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [search, setSearch] = useState('');
    const [activeTab, setActiveTab] = useState<'genre' | 'vibe' | 'bpm'>('genre');

    const genres = musicSteps.find(s => s.key === 'genre')?.options || [];
    const vibes = musicSteps.find(s => s.key === 'vibe')?.options || [];
    const bpms = musicSteps.find(s => s.key === 'bpm')?.options || [];

    const filterOptions = (options: typeof genres) => {
        if (!search) return options;
        return options.filter(opt =>
            opt.label.toLowerCase().includes(search.toLowerCase()) ||
            opt.subtitle.toLowerCase().includes(search.toLowerCase())
        );
    };

    const handleSelect = (style: string) => {
        onSelect(style);
        setIsOpen(false);
        setSearch(''); // Clear search after selection
    };

    const handleOpenChange = (open: boolean) => {
        setIsOpen(open);
        if (!open) {
            setSearch(''); // Clear search when dialog closes
        }
    };

    return (
        <Dialog.Root open={isOpen} onOpenChange={handleOpenChange}>
            <Dialog.Trigger asChild>
                {trigger || (
                    <button
                        type="button"
                        className="text-sm text-lime-400 hover:text-lime-300 underline underline-offset-4 transition-colors flex items-center gap-1"
                    >
                        <Music className="w-3 h-3" />
                        Explorar Presets
                    </button>
                )}
            </Dialog.Trigger>
            <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 bg-black/80 z-50 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
                <Dialog.Content className="fixed left-[50%] top-[50%] z-50 grid w-full max-w-2xl translate-x-[-50%] translate-y-[-50%] gap-4 border border-gray-800 bg-gray-950 p-6 shadow-2xl duration-200 sm:rounded-xl data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0">
                    <div className="flex flex-col gap-4">
                        <div className="flex items-center justify-between border-b border-gray-800 pb-3">
                            <Dialog.Title className="text-xl font-bold text-white flex items-center gap-2">
                                {variant === 'positive' ? '✅' : '🚫'} Biblioteca de Estilos
                            </Dialog.Title>
                            <Dialog.Close className="rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground text-gray-400 hover:text-white">
                                <X className="w-4 h-4" />
                                <span className="sr-only">Close</span>
                            </Dialog.Close>
                        </div>

                        <div className="relative">
                            <Search className="absolute left-2 top-2.5 h-4 w-4 text-gray-500" />
                            <Input
                                placeholder="Buscar estilo..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="pl-8 bg-gray-900 border-gray-800 focus:ring-lime-400"
                            />
                        </div>

                        <div className="flex gap-2 border-b border-gray-800 pb-2 overflow-x-auto">
                            <button
                                type="button"
                                onClick={() => setActiveTab('genre')}
                                className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${activeTab === 'genre'
                                    ? 'bg-lime-400/20 text-lime-400 border border-lime-400/30'
                                    : 'text-gray-400 hover:text-white hover:bg-gray-900'
                                    }`}
                            >
                                <Music className="w-4 h-4" />
                                Gêneros
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveTab('vibe')}
                                className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${activeTab === 'vibe'
                                    ? 'bg-purple-400/20 text-purple-400 border border-purple-400/30'
                                    : 'text-gray-400 hover:text-white hover:bg-gray-900'
                                    }`}
                            >
                                <Sparkles className="w-4 h-4" />
                                Vibes
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveTab('bpm')}
                                className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${activeTab === 'bpm'
                                    ? 'bg-orange-400/20 text-orange-400 border border-orange-400/30'
                                    : 'text-gray-400 hover:text-white hover:bg-gray-900'
                                    }`}
                            >
                                <span className="text-sm">⏱️</span>
                                BPM/Ritmo
                            </button>
                        </div>

                        <div className="max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {filterOptions(
                                    activeTab === 'genre' ? genres :
                                    activeTab === 'vibe' ? vibes :
                                    bpms
                                ).map((option) => (
                                    <button
                                        key={option.id}
                                        type="button"
                                        onClick={() => handleSelect(option.label.toLowerCase())}
                                        className="flex items-start gap-3 p-4 rounded-lg border border-gray-800 bg-gray-900/50 hover:bg-gray-800 hover:border-lime-400/30 hover:shadow-lg transition-all group text-left"
                                    >
                                        <span className="text-3xl group-hover:scale-110 transition-transform duration-200 flex-shrink-0">
                                            {option.icon}
                                        </span>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 mb-1">
                                                <span className="font-semibold text-gray-200 group-hover:text-white truncate">
                                                    {option.label}
                                                </span>
                                                <Badge
                                                    variant="secondary"
                                                    className={`text-[10px] h-5 px-1.5 ${option.tagColor} bg-opacity-20 text-white border-0 flex-shrink-0`}
                                                >
                                                    {option.tag}
                                                </Badge>
                                            </div>
                                            <p className="text-xs text-gray-500 group-hover:text-gray-400 line-clamp-1">
                                                {option.subtitle}
                                            </p>
                                        </div>
                                    </button>
                                ))}

                                {filterOptions(
                                    activeTab === 'genre' ? genres :
                                    activeTab === 'vibe' ? vibes :
                                    bpms
                                ).length === 0 && (
                                    <div className="col-span-2 text-center py-12 text-gray-500">
                                        <Search className="w-12 h-12 mx-auto mb-3 opacity-20" />
                                        <p className="text-sm">Nenhum estilo encontrado</p>
                                        <p className="text-xs mt-1">Tente outro termo de busca</p>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Footer with Tips */}
                        <div className="pt-4 border-t border-gray-800">
                            <p className="text-xs text-gray-500 flex items-start gap-2">
                                <span className="flex-shrink-0">💡</span>
                                <span>
                                    {variant === 'positive'
                                        ? 'Selecione estilos que você deseja incluir na música'
                                        : 'Selecione estilos que você quer evitar na música'}
                                </span>
                            </p>
                        </div>
                    </div>
                </Dialog.Content>
            </Dialog.Portal>
        </Dialog.Root>
    );
}
