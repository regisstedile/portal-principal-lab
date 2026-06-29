"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AudioUploader } from '@/components/audio-analyst/audio-uploader';
import { AnalysisViewer } from '@/components/audio-analyst/analysis-viewer';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { AudioAnalysis, AnalysisType, ANALYSIS_TYPE_LABELS } from '@/lib/types/audio-analysis';
import { Sparkles, ExternalLink } from 'lucide-react';

export default function AudioAnalystPage() {
  const router = useRouter();
  const [analysis, setAnalysis] = useState<AudioAnalysis | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const handleAnalyze = async (file: File, analysisType: AnalysisType) => {
    setIsAnalyzing(true);
    setAnalysis(null);

    try {
      const response = await fetch(`/api/analyze-audio?analysisType=${analysisType}`, {
        method: 'POST',
        body: file,
        headers: {
          'Content-Type': file.type,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Falha ao analisar áudio');
      }

      setAnalysis(data);
      toast.success(`${ANALYSIS_TYPE_LABELS[analysisType]} concluída!`);
    } catch (error: unknown) {
      console.error('Analysis error:', error);
      toast.error(error instanceof Error ? error.message : 'Algo deu errado');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleRemix = () => {
    if (analysis && 'reverse_prompt' in analysis) {
      // Navigate to the music generator with the reverse prompt
      sessionStorage.setItem('remixPrompt', analysis.reverse_prompt);
      router.push('/music-generator?quickMode=true');
    } else {
      toast.error('Nenhum prompt reverso disponível para remix');
    }
  };

  return (
    <div className="min-h-screen bg-black text-white p-8">
      <div className="max-w-6xl mx-auto space-y-12">
        {/* Header */}
        <div className="text-center space-y-4">
          <h1 className="text-5xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-lime-400 to-emerald-500">
            Analista de Áudio
          </h1>
          <p className="text-xl text-gray-400 max-w-2xl mx-auto">
            Envie qualquer faixa para descobrir seu DNA musical. Powered by Gemini 2.0 Flash.
          </p>
          <p className="text-sm text-gray-500 max-w-xl mx-auto">
            Tamanho máximo: 100MB • Formatos suportados: MP3, WAV, M4A, OGG
          </p>
        </div>

        {/* Main Content */}
        <div className="space-y-12">
          <AudioUploader onAnalyze={handleAnalyze} isAnalyzing={isAnalyzing} />

          {analysis && (
            <>
              <AnalysisViewer analysis={analysis} />

              {/* Remix Action */}
              <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-800">
                <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-lime-400" />
                  Remixar Este Estilo
                </h3>
                <p className="text-gray-400 mb-4">
                  Use os elementos de estilo identificados pela IA para gerar novas músicas com características similares.
                </p>
                <div className="flex flex-wrap gap-3">
                  <Button
                    onClick={handleRemix}
                    className="bg-lime-400 text-black hover:bg-lime-500 flex items-center gap-2"
                  >
                    <Sparkles className="w-4 h-4" />
                    Gerar Faixa Similar
                  </Button>
                  <Button
                    onClick={() => router.push('/music-generator')}
                    variant="outline"
                    className="border-gray-600 text-gray-300 hover:bg-gray-800 flex items-center gap-2"
                  >
                    <ExternalLink className="w-4 h-4" />
                    Criar Nova Música
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}