'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { InstrumentalToggle } from './instrumental-toggle';
import { useMusicGenerator } from '@/hooks/use-music-generator';
import { RefreshCw, Music } from 'lucide-react';
import { toast } from 'sonner';

interface QuickGenProps {
  className?: string;
  customPrompt?: string;
  onCustomPromptChange?: (prompt: string) => void;
}

export function QuickGen({ className, customPrompt, onCustomPromptChange }: QuickGenProps) {
  const [isInstrumental, setIsInstrumental] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const { generateQuickAudio } = useMusicGenerator();

  const handleQuickGenerate = async () => {
    if (!customPrompt?.trim()) {
      toast.error('Por favor, insira um prompt');
      return;
    }

    setIsGenerating(true);
    try {
      // Use the existing quick audio generation function
      const durationSeconds = 180; // Default duration
      const audioUrl = await generateQuickAudio(customPrompt, durationSeconds, isInstrumental);

      if (audioUrl) {
        toast.success('Música gerada com sucesso!');
      }
    } catch (error) {
      console.error('Error in quick generation:', error);
      toast.error('Falha ao gerar música. Por favor, tente novamente.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <Card className={`bg-gray-900 border-gray-800 ${className}`}>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Music className="w-5 h-5 text-lime-400" />
          <CardTitle className="text-white">Gerador Rápido de Música</CardTitle>
        </div>
        <p className="text-gray-400 text-sm">
          Gere música diretamente de um prompt de texto
        </p>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <Textarea
            value={customPrompt || ''}
            onChange={(e) => onCustomPromptChange?.(e.target.value)}
            placeholder="Descreva a música que você quer gerar..."
            className="bg-gray-800 border-gray-700 text-white placeholder-gray-500 min-h-[100px]"
            disabled={isGenerating}
          />

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <InstrumentalToggle
              isInstrumental={isInstrumental}
              onToggle={setIsInstrumental}
            />

            <Button
              onClick={handleQuickGenerate}
              disabled={isGenerating || !customPrompt?.trim()}
              className="bg-lime-400 text-black hover:bg-lime-500 flex items-center gap-2"
            >
              {isGenerating ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Gerando...
                </>
              ) : (
                'Gerar Música'
              )}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}