'use client';

import { useState } from 'react';
import { Copy, Download, CheckCircle2, FileText, RotateCcw } from 'lucide-react';
import { GeneratorState } from '@/lib/generator-data';
import { generateVEO3Prompt, generateSummary } from '@/lib/veo3-generator';

interface PromptGeneratorProps {
    selections: GeneratorState['selections'];
    onReset: () => void;
}

export function PromptGenerator({ selections, onReset }: PromptGeneratorProps) {
    const [copied, setCopied] = useState(false);
    const [view, setView] = useState<'xml' | 'summary'>('xml');

    const xmlPrompt = generateVEO3Prompt(selections);
    const summary = generateSummary(selections);

    const handleCopy = async () => {
        await navigator.clipboard.writeText(view === 'xml' ? xmlPrompt : summary);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleDownload = () => {
        const content = view === 'xml' ? xmlPrompt : summary;
        const extension = view === 'xml' ? '.xml' : '.txt';
        const mimeType = view === 'xml' ? 'application/xml' : 'text/plain';

        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `veo3-character-${Date.now()}${extension}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    return (
        <div className="min-h-screen bg-gray-950 text-white py-12 px-6">
            <div className="max-w-5xl mx-auto">
                <div className="mb-8 text-center">
                    <div className="flex items-center justify-center gap-3 mb-4">
                        <div className="w-16 h-16 rounded-full bg-green-500/20 flex items-center justify-center">
                            <CheckCircle2 className="w-10 h-10 text-green-400" />
                        </div>
                    </div>
                    <h1 className="text-4xl font-bold mb-2">Personagem Gerado!</h1>
                    <p className="text-gray-400 text-lg mb-4">
                        Prompt pronto para gerar seu vídeo realista
                    </p>

                    {/* Character Count and Save Indicator */}
                    <div className="flex items-center justify-center gap-4">
                        <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-green-500/20 border border-green-500/30 text-green-400 font-semibold">
                            {xmlPrompt.length} caracteres
                        </span>
                        <span className="inline-flex items-center gap-2 text-green-400 font-medium">
                            <CheckCircle2 className="w-4 h-4" />
                            Salvo
                        </span>
                    </div>
                </div>

                <div className="flex gap-2 mb-6 justify-center">
                    <button
                        onClick={() => setView('xml')}
                        className={`px-6 py-3 rounded-lg font-semibold transition-all ${view === 'xml'
                            ? 'bg-lime-400 text-black'
                            : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                            }`}
                    >
                        <FileText className="w-5 h-5 inline mr-2" />
                        XML Prompt
                    </button>
                    <button
                        onClick={() => setView('summary')}
                        className={`px-6 py-3 rounded-lg font-semibold transition-all ${view === 'summary'
                            ? 'bg-lime-400 text-black'
                            : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                            }`}
                    >
                        <FileText className="w-5 h-5 inline mr-2" />
                        Resumo
                    </button>
                </div>

                <div className="bg-gray-900 rounded-lg border border-gray-800 overflow-hidden mb-6">
                    <div className="flex items-center justify-between px-6 py-4 bg-gray-800 border-b border-gray-700">
                        <div className="flex items-center gap-3">
                            <div className="flex gap-2">
                                <div className="w-3 h-3 rounded-full bg-red-500"></div>
                                <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
                                <div className="w-3 h-3 rounded-full bg-green-500"></div>
                            </div>
                            <span className="text-sm text-gray-400 font-mono">
                                {view === 'xml' ? 'veo3-prompt.xml' : 'character-summary.txt'}
                            </span>
                        </div>
                        <div className="flex gap-2">
                            <button
                                onClick={handleCopy}
                                className="flex items-center gap-2 px-4 py-2 rounded-lg border-2 border-gray-700 bg-gray-800 hover:bg-gray-700 transition-colors text-sm font-semibold"
                            >
                                {copied ? (
                                    <>
                                        <CheckCircle2 className="w-4 h-4 text-green-400" />
                                        Copiado!
                                    </>
                                ) : (
                                    <>
                                        <Copy className="w-4 h-4" />
                                        Copiar Prompt
                                    </>
                                )}
                            </button>
                            <button
                                onClick={handleDownload}
                                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 border-2 border-gray-700 text-white transition-colors text-sm font-semibold"
                            >
                                <Download className="w-4 h-4" />
                                Baixar
                            </button>
                        </div>
                    </div>
                    <div className="p-6 overflow-x-auto">
                        <pre className="text-sm font-mono text-gray-300 leading-relaxed">
                            {view === 'xml' ? xmlPrompt : summary}
                        </pre>
                    </div>
                </div>

                <div className="flex gap-4 justify-center">
                    <button
                        onClick={onReset}
                        className="flex items-center gap-2 px-8 py-3 rounded-lg bg-lime-400 hover:bg-lime-500 text-black font-bold transition-colors text-lg"
                    >
                        <RotateCcw className="w-5 h-5" />
                        Criar Novo Personagem
                    </button>
                </div>

                <div className="mt-12 p-6 bg-gray-900 rounded-lg border border-gray-800">
                    <h3 className="text-lg font-semibold mb-3">Como usar este prompt:</h3>
                    <ol className="space-y-2 text-gray-400">
                        <li>1. Copie o XML acima ou faça o download</li>
                        <li>2. Acesse a plataforma VEO-3 ou ferramenta de geração de vídeos</li>
                        <li>3. Cole o prompt XML no campo apropriado</li>
                        <li>4. Ajuste parâmetros adicionais conforme necessário</li>
                        <li>5. Gere seu vídeo realista com o personagem configurado</li>
                    </ol>
                </div>
            </div>
        </div>
    );
}
