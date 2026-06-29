import { useState } from 'react';
import { Copy, Check, Music, RefreshCw, Download, Edit } from 'lucide-react';
import { Section, CompositionPlanSchemaType } from '@/lib/validation/music-api';
import { useRouter } from 'next/navigation';

export interface CompositionPlan {
    model_id: string;
    composition_plan: CompositionPlanSchemaType;
}

interface PlanEditorProps {
    plan: CompositionPlan;
    onGenerate?: (plan: CompositionPlan) => void;
    isGenerating?: boolean;
    progress?: number;
}

export function PlanEditor({ plan, onGenerate, isGenerating, progress }: PlanEditorProps) {
    const [copied, setCopied] = useState(false);
    const router = useRouter();

    const jsonString = JSON.stringify(plan, null, 2);
    const charCount = jsonString.length;

    const handleCopyJSON = async () => {
        try {
            await navigator.clipboard.writeText(jsonString);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch (err: unknown) { // Changed to unknown
            console.error('Failed to copy:', err);
        }
    };

    const handleDownloadJSON = () => {
        const blob = new Blob([jsonString], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'composition-plan.json';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const totalDuration =
        plan?.composition_plan?.sections?.reduce((acc: number, section: Section) => acc + section.duration_ms, 0) || 0;
    const sectionsCount = plan?.composition_plan?.sections?.length || 0;
    const hasLyrics = !!plan?.composition_plan?.vocals;

    return (
        <div className="w-full max-w-7xl mx-auto bg-gray-950 rounded-xl p-6 border border-gray-800 shadow-2xl">
            {/* Header */}
            <div className="flex items-center justify-between mb-8 pb-6 border-b border-gray-800">
                <div>
                    <h2 className="text-3xl font-bold text-white mb-2 flex items-center gap-3">
                        <span className="text-lime-400">🎼</span>
                        Composition Plan (JSON)
                    </h2>
                    <div className="flex items-center gap-4">
                        <p className="text-gray-400">ElevenLabs API format - Ready to use</p>
                        <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-green-500/10 border border-green-500/20 text-green-400 text-sm font-medium">
                            <Check className="w-3 h-3" />
                            Salvo
                        </div>
                        <div className="text-sm text-gray-500 font-mono">
                            {charCount} caracteres
                        </div>
                    </div>
                </div>
                <div className="text-right bg-gray-900 px-4 py-2 rounded-lg border border-gray-800">
                    <div className="text-xs text-gray-500 uppercase tracking-wider mb-1">Metadata</div>
                    <div className="text-sm text-gray-300">
                        <div>Model: {plan.model_id}</div>
                        <div>Duration: {(totalDuration / 1000).toFixed(1)}s</div>
                        <div>Sections: {sectionsCount}</div>
                        {hasLyrics && <div className="text-lime-400">🎤 Lyrics Included</div>}
                    </div>
                </div>
            </div>

            {/* Global Styles */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div className="bg-gray-900 rounded-lg p-4 border border-gray-800">
                    <div className="text-sm font-bold text-lime-400 mb-3">✅ Positive Global Styles</div>
                    <div className="flex flex-wrap gap-2">
                        {plan.composition_plan?.positive_global_styles?.map((style: string, idx: number) => (
                            <span
                                key={idx}
                                className="px-3 py-1 bg-lime-400/20 text-lime-400 rounded text-xs"
                            >
                                {style}
                            </span>
                        ))}
                    </div>
                </div>
                <div className="bg-gray-900 rounded-lg p-4 border border-gray-800">
                    <div className="text-sm font-bold text-red-400 mb-3">🚫 Negative Global Styles</div>
                    <div className="flex flex-wrap gap-2">
                        {plan.composition_plan?.negative_global_styles?.map((style: string, idx: number) => (
                            <span
                                key={idx}
                                className="px-3 py-1 bg-red-400/20 text-red-400 rounded text-xs"
                            >
                                {style}
                            </span>
                        ))}
                    </div>
                </div>
            </div>

            {/* Sections Summary */}
            <div className="mb-6">
                <div className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-3">
                    Arrangement Structure
                </div>
                <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                    {plan.composition_plan?.sections?.map((section: Section, idx: number) => (
                        <div
                            key={idx}
                            className="bg-gray-900 rounded-lg p-3 border border-gray-800"
                        >
                            <div className="font-bold text-white text-sm mb-1">{section.section_name}</div>
                            <div className="text-xs text-gray-400 mb-2">
                                {(section.duration_ms / 1000).toFixed(1)}s
                            </div>
                            <div className="text-xs text-gray-500">
                                {section.lines?.length || 0} lines
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* JSON Display */}
            <div className="mb-8">
                <div className="flex items-center justify-between mb-3">
                    <div className="text-sm font-bold text-gray-400 uppercase tracking-wider">
                        Complete JSON (ElevenLabs API Format)
                    </div>
                    <div className="flex gap-2">
                        <button
                            onClick={handleDownloadJSON}
                            className="flex items-center gap-2 px-3 py-1.5 bg-gray-800 hover:bg-gray-700 rounded text-xs text-gray-300 transition-colors"
                        >
                            <Download className="w-3 h-3" />
                            Download JSON
                        </button>
                    </div>
                </div>
                <div className="bg-gray-900 rounded-xl p-6 border border-gray-800 max-h-[50vh] overflow-y-auto">
                    <pre className="text-xs text-gray-300 whitespace-pre-wrap font-mono leading-relaxed">
                        {jsonString}
                    </pre>
                </div>
            </div>

            {/* Actions */}
            <div className="flex justify-between items-center pt-6 border-t border-gray-800">
                <div className="flex gap-3">
                    <button
                        onClick={handleCopyJSON}
                        className="flex items-center gap-2 px-6 py-3 bg-gray-800 hover:bg-gray-700 rounded-lg transition-colors text-white font-medium"
                    >
                        {copied ? (
                            <>
                                <Check className="w-5 h-5 text-lime-400" />
                                Copiado!
                            </>
                        ) : (
                            <>
                                <Copy className="w-5 h-5" />
                                Copiar JSON
                            </>
                        )}
                    </button>

                    <button
                        onClick={() => {
                            sessionStorage.setItem('compositionPlan', JSON.stringify(plan));
                            router.push('/music-generator/composer');
                        }}
                        className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors text-white font-medium"
                    >
                        <Edit className="w-5 h-5" />
                        Editar Plano
                    </button>
                </div>

                <div className="flex gap-3 items-center">
                    {onGenerate && (
                        <button
                            onClick={() => onGenerate(plan)}
                            disabled={isGenerating}
                            className="flex items-center gap-2 px-6 py-3 bg-lime-400 hover:bg-lime-500 text-black rounded-lg transition-colors font-semibold disabled:opacity-60 disabled:cursor-not-allowed"
                        >
                            {isGenerating ? (
                                <RefreshCw className="w-4 h-4 animate-spin" />
                            ) : (
                                <Music className="w-4 h-4" />
                            )}
                            {isGenerating ? `Gerando áudio... ${Math.round(progress || 0)}%` : 'Gerar áudio'}
                        </button>
                    )}

                    <button
                        onClick={() => window.location.reload()}
                        className="flex items-center gap-2 px-6 py-3 bg-gray-800 hover:bg-gray-700 rounded-lg transition-colors text-white font-medium"
                    >
                        <RefreshCw className="w-5 h-5" />
                        Create New
                    </button>

                    <div className="px-6 py-3 bg-lime-400/10 border border-lime-400/30 rounded-lg">
                        <div className="flex items-center gap-2">
                            <Music className="w-5 h-5 text-lime-400" />
                            <div className="text-left">
                                <div className="text-xs text-gray-400">Ready for</div>
                                <div className="text-sm font-bold text-lime-400">ElevenLabs API</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Usage Instructions */}
            <div className="mt-8 p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                <div className="text-sm font-bold text-blue-400 mb-2">ℹ️ How to Use</div>
                <div className="text-xs text-gray-400 space-y-1">
                    <div>1. Clique em &quot;Copiar JSON&quot; para copiar o plano completo</div>
                    <div>2. Use diretamente com ElevenLabs endpoint: <code className="text-lime-400">/v1/music/compose-detailed</code></div>
                    <div>3. Ou faça download como .json e importe na sua aplicação</div>
                    <div>4. O JSON inclui estilos globais, seções e bloco de vocals</div>
                </div>
            </div>
        </div>
    );
}
