'use client';

import { useState } from 'react';
import { Download, Layers, X, Music, AlertCircle, CheckCircle2, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { useFocusTrap } from '@/hooks/use-focus-trap';

interface ExportModalProps {
    isOpen: boolean;
    onClose: () => void;
    audioUrl: string;
}

export function ExportModal({ isOpen, onClose, audioUrl }: ExportModalProps) {
    const [isSeparating, setIsSeparating] = useState(false);
    const [separationProgress, setSeparationProgress] = useState(0);
    const [separationStatus, setSeparationStatus] = useState<string>('');
    const containerRef = useFocusTrap(isOpen, onClose);

    if (!isOpen) return null;

    const handleDownloadMp3 = async () => {
        try {
            const response = await fetch(audioUrl);
            if (!response.ok) throw new Error('Failed to fetch audio');

            const blob = await response.blob();
            const url = URL.createObjectURL(blob);

            const a = document.createElement('a');
            a.href = url;
            a.download = `generated_track_${Date.now()}.mp3`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);

            setTimeout(() => URL.revokeObjectURL(url), 1000);
            toast.success('Download do MP3 iniciado!');
        } catch (error) {
            console.error('Error downloading MP3:', error);
            toast.error('Erro ao baixar o MP3.');
        }
    };

    const handleSeparateStems = async () => {
        setIsSeparating(true);
        setSeparationProgress(10);
        setSeparationStatus('Preparando áudio...');

        // Timeout safety
        const timeoutId = setTimeout(() => {
            if (isSeparating) {
                setIsSeparating(false);
                setSeparationStatus('Tempo limite excedido.');
                toast.error('A separação demorou muito. Tente novamente.');
            }
        }, 180000); // 3 minutes

        try {
            // 1. Prepare file
            const response = await fetch(audioUrl);
            if (!response.ok) throw new Error('Failed to fetch audio');

            setSeparationProgress(30);
            setSeparationStatus('Enviando para processamento IA...');

            const blob = await response.blob();
            const file = new File([blob], 'track.mp3', { type: 'audio/mpeg' });
            const formData = new FormData();
            formData.append('file', file);

            // 2. Request separation
            const stemsResponse = await fetch('/api/music/stems', {
                method: 'POST',
                body: formData,
            });

            clearTimeout(timeoutId);

            if (!stemsResponse.ok) {
                const errorData = await stemsResponse.json();
                throw new Error(errorData.error || 'Failed to separate stems');
            }

            setSeparationProgress(80);
            setSeparationStatus('Baixando arquivos separados...');

            // 3. Download ZIP
            const stemsBlob = await stemsResponse.blob();
            const stemsUrl = URL.createObjectURL(stemsBlob);

            const a = document.createElement('a');
            a.href = stemsUrl;
            a.download = `stems_${Date.now()}.zip`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);

            setTimeout(() => URL.revokeObjectURL(stemsUrl), 1000);

            setSeparationProgress(100);
            setSeparationStatus('Concluído!');
            toast.success('Stems baixados com sucesso!');

            // Reset after a moment
            setTimeout(() => {
                setIsSeparating(false);
                setSeparationProgress(0);
                setSeparationStatus('');
            }, 2000);

        } catch (error: unknown) {
            clearTimeout(timeoutId);
            console.error('Error getting stems:', error);
            setIsSeparating(false);
            setSeparationStatus('Erro na separação.');
            toast.error(`Erro: ${(error instanceof Error ? error.message : 'Falha desconhecida')}`);
        }
    };

    return (
        <div
            className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="export-modal-title"
        >
            <div
                ref={containerRef}
                className="bg-gray-900 rounded-xl border border-gray-700 max-w-md w-full shadow-2xl overflow-hidden"
                tabIndex={-1}
            >
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-800 bg-gray-900/50">
                    <h2 id="export-modal-title" className="text-xl font-bold text-white flex items-center gap-2">
                        <Download className="w-5 h-5 text-lime-400" />
                        Exportar Música
                    </h2>
                    <button
                        onClick={onClose}
                        className="text-gray-400 hover:text-white transition-colors p-1 hover:bg-gray-800 rounded-full"
                        aria-label="Fechar"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="p-6 space-y-6">
                    {/* MP3 Option */}
                    <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700 hover:border-gray-600 transition-colors">
                        <div className="flex items-start justify-between mb-4">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-lime-400/10 rounded-lg text-lime-400">
                                    <Music className="w-6 h-6" />
                                </div>
                                <div>
                                    <h3 className="font-bold text-white">Arquivo MP3</h3>
                                    <p className="text-sm text-gray-400">Mixagem completa em alta qualidade</p>
                                </div>
                            </div>
                        </div>
                        <button
                            onClick={handleDownloadMp3}
                            className="w-full py-2.5 bg-gray-700 hover:bg-gray-600 text-white font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
                        >
                            <Download className="w-4 h-4" />
                            Baixar MP3
                        </button>
                    </div>

                    {/* Stems Option */}
                    <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700 hover:border-gray-600 transition-colors">
                        <div className="flex items-start justify-between mb-4">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-purple-500/10 rounded-lg text-purple-400">
                                    <Layers className="w-6 h-6" />
                                </div>
                                <div>
                                    <h3 className="font-bold text-white">Separar Stems</h3>
                                    <p className="text-sm text-gray-400">Faixas separadas (Bateria, Baixo, etc.)</p>
                                </div>
                            </div>
                        </div>

                        {isSeparating ? (
                            <div className="space-y-3">
                                <div className="flex items-center justify-between text-sm">
                                    <span className="text-lime-400 font-medium animate-pulse">
                                        {separationStatus}
                                    </span>
                                    <span className="text-gray-500">{separationProgress}%</span>
                                </div>
                                <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
                                    <div
                                        className="h-full bg-lime-400 transition-all duration-500 ease-out"
                                        style={{ width: `${separationProgress}%` }}
                                    />
                                </div>
                                <p className="text-xs text-gray-500 text-center">
                                    Isso pode levar alguns minutos. Por favor, aguarde.
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                <div className="text-xs text-gray-500 bg-gray-900/50 p-2 rounded border border-gray-800 flex items-start gap-2">
                                    <AlertCircle className="w-4 h-4 text-gray-400 shrink-0 mt-0.5" />
                                    <span>
                                        Gera um arquivo ZIP contendo 4 faixas separadas:
                                        <strong> Drums, Bass, Other, Vocals</strong>.
                                    </span>
                                </div>
                                <button
                                    onClick={handleSeparateStems}
                                    className="w-full py-2.5 bg-purple-600 hover:bg-purple-500 text-white font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
                                >
                                    <RefreshCw className="w-4 h-4" />
                                    Iniciar Separação
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
