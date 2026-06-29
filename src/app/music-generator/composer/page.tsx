'use client';

import { useState, useEffect } from 'react';
import { CompositionPlanEditor, CompositionPlan } from '@/components/music-generator/composition-plan-editor';
import { DynamicMusicPlayer } from '@/components/dynamic-components';
import { toast } from 'sonner';

export default function ComposerPage() {
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [initialPlan, setInitialPlan] = useState<CompositionPlan | undefined>();

  useEffect(() => {
    // Load plan from sessionStorage if available
    const savedPlan = sessionStorage.getItem('compositionPlan');
    if (savedPlan) {
      try {
        const plan = JSON.parse(savedPlan);
        setInitialPlan(plan);
        sessionStorage.removeItem('compositionPlan');
      } catch (error) {
        console.error('Error loading plan from sessionStorage:', error);
      }
    }
  }, []);

  const handleGenerate = async (plan: CompositionPlan) => {
    setIsGenerating(true);
    setProgress(0);

    try {
      // Simulate progress
      const progressInterval = setInterval(() => {
        setProgress((prev) => Math.min(prev + 10, 90));
      }, 500);

      const response = await fetch('/api/music/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(plan),
      });

      clearInterval(progressInterval);

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Falha ao gerar música');
      }

      const audioBlob = await response.blob();
      const url = URL.createObjectURL(audioBlob);

      setProgress(100);
      setAudioUrl(url);
      toast.success('Música gerada com sucesso!');
    } catch (error) {
      console.error('Error generating music:', error);
      toast.error(error instanceof Error ? error.message : 'Erro ao gerar música');
    } finally {
      setIsGenerating(false);
      setTimeout(() => setProgress(0), 1000);
    }
  };

  const handleReset = () => {
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
    }
    setAudioUrl(null);
  };

  if (audioUrl) {
    return (
      <div className="min-h-screen bg-gray-950 text-white py-12 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="mb-8 flex items-center gap-3">
            <span className="text-3xl">🎧</span>
            <h1 className="text-2xl font-bold">Música Gerada</h1>
          </div>
          <DynamicMusicPlayer audioUrl={audioUrl} onReset={handleReset} />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white py-12 px-6">
      <CompositionPlanEditor
        initialPlan={initialPlan}
        onGenerate={handleGenerate}
        isGenerating={isGenerating}
        progress={progress}
      />
    </div>
  );
}
