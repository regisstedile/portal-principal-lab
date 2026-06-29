"use client";

import { Copy, Check, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  AudioAnalysis,
  StandardAnalysis,
  ProducerAnalysis,
  DJAnalysis,
  MusicianAnalysis,
  ANALYSIS_TYPE_LABELS
} from '@/lib/types/audio-analysis';

interface AnalysisViewerProps {
  analysis: AudioAnalysis;
}

export function AnalysisViewer({ analysis }: AnalysisViewerProps) {
  const [copied, setCopied] = useState(false);
  const router = useRouter();

  const handleCopy = () => {
    navigator.clipboard.writeText(analysis.reverse_prompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRemix = () => {
    const params = new URLSearchParams();
    params.set('prompt', analysis.reverse_prompt);
    // Add other metadata if useful for pre-filling
    if (analysis.genre) params.set('genre', analysis.genre);
    if ('vibe' in analysis) params.set('vibe', analysis.vibe);

    router.push(`/music-generator?${params.toString()}`);
  };

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Type Badge */}
      <div className="flex items-center gap-3">
        <Badge className="bg-lime-400 text-black hover:bg-lime-500">
          {ANALYSIS_TYPE_LABELS[analysis.type]}
        </Badge>
      </div>

      {/* Render based on analysis type */}
      {analysis.type === 'standard' && <StandardView analysis={analysis} />}
      {analysis.type === 'producer' && <ProducerView analysis={analysis} />}
      {analysis.type === 'dj' && <DJView analysis={analysis} />}
      {analysis.type === 'musician' && <MusicianView analysis={analysis} />}

      {/* Reverse Prompt (Common to all types) */}
      <Card className="bg-gradient-to-r from-gray-900 to-gray-800 border-lime-500/30">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-lime-400">Prompt de Geração IA</CardTitle>
          <div className="flex items-center gap-4">
            <button
              onClick={handleRemix}
              className="flex items-center gap-2 text-sm font-medium text-lime-400 hover:text-lime-300 transition-colors bg-lime-400/10 px-3 py-1.5 rounded-md border border-lime-400/20 hover:bg-lime-400/20"
            >
              <Sparkles className="w-4 h-4" />
              Remix / Gerar Similar
            </button>
            <button
              onClick={handleCopy}
              className="flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors"
            >
              {copied ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
              {copied ? "Copiado!" : "Copiar Prompt"}
            </button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="bg-black/50 p-4 rounded-lg border border-gray-700 font-mono text-sm text-gray-300 whitespace-pre-wrap">
            {analysis.reverse_prompt}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ========================================
// STANDARD ANALYSIS VIEW
// ========================================

function StandardView({ analysis }: { analysis: StandardAnalysis }) {
  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Key Stats */}
        <Card className="bg-gray-900 border-gray-800">
          <CardHeader>
            <CardTitle className="text-lime-400">Identidade Musical</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h4 className="text-sm text-gray-400 mb-1">Gênero</h4>
              <p className="text-lg font-medium text-white">{analysis.genre}</p>
            </div>
            <div>
              <h4 className="text-sm text-gray-400 mb-1">Vibe</h4>
              <p className="text-white">{analysis.vibe}</p>
            </div>
            <div className="flex gap-6">
              <div>
                <h4 className="text-sm text-gray-400 mb-1">BPM</h4>
                <p className="text-xl font-bold text-white">{analysis.bpm}</p>
              </div>
              <div>
                <h4 className="text-sm text-gray-400 mb-1">Tom</h4>
                <p className="text-xl font-bold text-white">{analysis.key}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Instruments & Structure */}
        <Card className="bg-gray-900 border-gray-800">
          <CardHeader>
            <CardTitle className="text-lime-400">Composição</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h4 className="text-sm text-gray-400 mb-2">Instrumentos</h4>
              <div className="flex flex-wrap gap-2">
                {analysis.instruments.map((inst, i) => (
                  <Badge key={i} variant="secondary" className="bg-gray-800 text-gray-200 hover:bg-gray-700">
                    {inst}
                  </Badge>
                ))}
              </div>
            </div>
            <div>
              <h4 className="text-sm text-gray-400 mb-1">Estrutura</h4>
              <p className="text-white text-sm">{analysis.structure}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Creative Feedback */}
      <Card className="bg-gray-900 border-gray-800">
        <CardHeader>
          <CardTitle className="text-lime-400">Feedback Criativo</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-300 leading-relaxed">{analysis.creative_feedback}</p>
        </CardContent>
      </Card>
    </>
  );
}

// ========================================
// PRODUCER ANALYSIS VIEW
// ========================================

function ProducerView({ analysis }: { analysis: ProducerAnalysis }) {
  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Informações Básicas */}
        <Card className="bg-gray-900 border-gray-800">
          <CardHeader>
            <CardTitle className="text-lime-400">Informações da Faixa</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <h4 className="text-sm text-gray-400 mb-1">Genre</h4>
              <p className="text-white font-medium">{analysis.genre}</p>
            </div>
            <div>
              <h4 className="text-sm text-gray-400 mb-1">Vibe</h4>
              <p className="text-white text-sm">{analysis.vibe}</p>
            </div>
            <div className="flex gap-4">
              <div>
                <h4 className="text-sm text-gray-400 mb-1">BPM</h4>
                <p className="text-lg font-bold text-white">{analysis.bpm}</p>
              </div>
              <div>
                <h4 className="text-sm text-gray-400 mb-1">Key</h4>
                <p className="text-lg font-bold text-white">{analysis.key}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Instruments & Structure */}
        <Card className="bg-gray-900 border-gray-800 md:col-span-2">
          <CardHeader>
            <CardTitle className="text-lime-400">Instrumentação e Estrutura</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h4 className="text-sm text-gray-400 mb-2">Instruments</h4>
              <div className="flex flex-wrap gap-2">
                {analysis.instruments.map((inst, i) => (
                  <Badge key={i} variant="secondary" className="bg-gray-800 text-gray-200">
                    {inst}
                  </Badge>
                ))}
              </div>
            </div>
            <div>
              <h4 className="text-sm text-gray-400 mb-1">Structure</h4>
              <p className="text-white text-sm">{analysis.structure}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Production Analysis */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="bg-gray-900 border-gray-800">
          <CardHeader>
            <CardTitle className="text-lime-400">Análise de Mixagem</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-300 text-sm leading-relaxed">{analysis.mixing_analysis}</p>
          </CardContent>
        </Card>

        <Card className="bg-gray-900 border-gray-800">
          <CardHeader>
            <CardTitle className="text-lime-400">Notas de Masterização</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-300 text-sm leading-relaxed">{analysis.mastering_notes}</p>
          </CardContent>
        </Card>
      </div>

      {/* Techniques & Feedback */}
      <Card className="bg-gray-900 border-gray-800">
        <CardHeader>
          <CardTitle className="text-lime-400">Técnicas de Produção</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-300 leading-relaxed">{analysis.production_techniques}</p>
        </CardContent>
      </Card>

      <Card className="bg-gray-900 border-gray-800">
        <CardHeader>
          <CardTitle className="text-lime-400">Faixas de Referência</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-300">{analysis.reference_tracks}</p>
        </CardContent>
      </Card>

      <Card className="bg-gray-900 border-gray-800">
        <CardHeader>
          <CardTitle className="text-lime-400">Creative Feedback</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-300 leading-relaxed">{analysis.creative_feedback}</p>
        </CardContent>
      </Card>
    </>
  );
}

// ========================================
// DJ ANALYSIS VIEW
// ========================================

function DJView({ analysis }: { analysis: DJAnalysis }) {
  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Informações Básicas */}
        <Card className="bg-gray-900 border-gray-800">
          <CardHeader>
            <CardTitle className="text-lime-400">Informações da Faixa</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <h4 className="text-sm text-gray-400 mb-1">Genre</h4>
              <p className="text-white font-medium">{analysis.genre}</p>
            </div>
            <div className="flex gap-4">
              <div>
                <h4 className="text-sm text-gray-400 mb-1">BPM</h4>
                <p className="text-xl font-bold text-white">{analysis.bpm}</p>
              </div>
              <div>
                <h4 className="text-sm text-gray-400 mb-1">Key</h4>
                <p className="text-xl font-bold text-white">{analysis.key}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Energia & Dançabilidade */}
        <Card className="bg-gray-900 border-gray-800">
          <CardHeader>
            <CardTitle className="text-lime-400">Energia</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <h4 className="text-sm text-gray-400 mb-1">Nível de Energia</h4>
              <p className="text-2xl font-bold text-lime-400">{analysis.energy_level}/10</p>
            </div>
            <div>
              <h4 className="text-sm text-gray-400 mb-1">Dançabilidade</h4>
              <p className="text-2xl font-bold text-lime-400">{analysis.danceability}/10</p>
            </div>
          </CardContent>
        </Card>

        {/* Structure */}
        <Card className="bg-gray-900 border-gray-800">
          <CardHeader>
            <CardTitle className="text-lime-400">Duração da Faixa</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <h4 className="text-sm text-gray-400 mb-1">Intro</h4>
              <p className="text-white font-medium">{analysis.intro_length}</p>
            </div>
            <div>
              <h4 className="text-sm text-gray-400 mb-1">Outro</h4>
              <p className="text-white font-medium">{analysis.outro_length}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Mix Points */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="bg-gray-900 border-gray-800">
          <CardHeader>
            <CardTitle className="text-lime-400">Pontos de Entrada</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {analysis.mix_in_points.map((point, i) => (
                <li key={i} className="text-gray-300 text-sm flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-lime-400" />
                  {point}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card className="bg-gray-900 border-gray-800">
          <CardHeader>
            <CardTitle className="text-lime-400">Pontos de Saída</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {analysis.mix_out_points.map((point, i) => (
                <li key={i} className="text-gray-300 text-sm flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-lime-400" />
                  {point}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      {/* Breakdown Points */}
      <Card className="bg-gray-900 border-gray-800">
        <CardHeader>
          <CardTitle className="text-lime-400">Pontos de Breakdown e Drop</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {analysis.breakdown_points.map((point, i) => (
              <Badge key={i} className="bg-lime-400/20 text-lime-400 border-lime-400/30">
                {point}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Momento de Pico */}
      <Card className="bg-gray-900 border-gray-800">
        <CardHeader>
          <CardTitle className="text-lime-400">Momento de Pico</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-300">{analysis.peak_moment}</p>
        </CardContent>
      </Card>

      {/* Gêneros Compatíveis & Tags de Humor */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="bg-gray-900 border-gray-800">
          <CardHeader>
            <CardTitle className="text-lime-400">Gêneros Compatíveis</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {analysis.compatible_genres.map((genre, i) => (
                <Badge key={i} variant="secondary" className="bg-gray-800 text-gray-200">
                  {genre}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gray-900 border-gray-800">
          <CardHeader>
            <CardTitle className="text-lime-400">Tags de Humor</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {analysis.mood_tags.map((tag, i) => (
                <Badge key={i} variant="outline" className="border-lime-400 text-lime-400">
                  {tag}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}

// ========================================
// MUSICIAN ANALYSIS VIEW
// ========================================

function MusicianView({ analysis }: { analysis: MusicianAnalysis }) {
  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Informações Básicas */}
        <Card className="bg-gray-900 border-gray-800">
          <CardHeader>
            <CardTitle className="text-lime-400">Informações Básicas</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <h4 className="text-sm text-gray-400 mb-1">Genre</h4>
              <p className="text-white font-medium">{analysis.genre}</p>
            </div>
            <div>
              <h4 className="text-sm text-gray-400 mb-1">Tempo</h4>
              <p className="text-white text-sm">{analysis.tempo}</p>
            </div>
          </CardContent>
        </Card>

        {/* Key & Time */}
        <Card className="bg-gray-900 border-gray-800">
          <CardHeader>
            <CardTitle className="text-lime-400">Tom e Compasso</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <h4 className="text-sm text-gray-400 mb-1">Key</h4>
              <p className="text-white font-medium">{analysis.key}</p>
            </div>
            <div>
              <h4 className="text-sm text-gray-400 mb-1">Compasso</h4>
              <p className="text-xl font-bold text-white">{analysis.time_signature}</p>
            </div>
          </CardContent>
        </Card>

        {/* Form */}
        <Card className="bg-gray-900 border-gray-800">
          <CardHeader>
            <CardTitle className="text-lime-400">Forma Musical</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-white font-medium">{analysis.form}</p>
          </CardContent>
        </Card>
      </div>

      {/* Harmony & Melody */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="bg-gray-900 border-gray-800">
          <CardHeader>
            <CardTitle className="text-lime-400">Progressão de Acordes</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-300 text-sm leading-relaxed font-mono">{analysis.chord_progression}</p>
          </CardContent>
        </Card>

        <Card className="bg-gray-900 border-gray-800">
          <CardHeader>
            <CardTitle className="text-lime-400">Análise Harmônica</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-300 text-sm leading-relaxed">{analysis.harmony_analysis}</p>
          </CardContent>
        </Card>
      </div>

      {/* Melody & Rhythm */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="bg-gray-900 border-gray-800">
          <CardHeader>
            <CardTitle className="text-lime-400">Análise Melódica</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-300 text-sm leading-relaxed">{analysis.melody_analysis}</p>
          </CardContent>
        </Card>

        <Card className="bg-gray-900 border-gray-800">
          <CardHeader>
            <CardTitle className="text-lime-400">Padrões Rítmicos</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-300 text-sm leading-relaxed">{analysis.rhythm_patterns}</p>
          </CardContent>
        </Card>
      </div>

      {/* Instruments & Arranjo */}
      <Card className="bg-gray-900 border-gray-800">
        <CardHeader>
          <CardTitle className="text-lime-400">Instrumentação</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {analysis.instruments.map((inst, i) => (
              <Badge key={i} variant="secondary" className="bg-gray-800 text-gray-200">
                {inst}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card className="bg-gray-900 border-gray-800">
        <CardHeader>
          <CardTitle className="text-lime-400">Arranjo</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-300 leading-relaxed">{analysis.arrangement}</p>
        </CardContent>
      </Card>

      {/* Dinâmica & Techniques */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="bg-gray-900 border-gray-800">
          <CardHeader>
            <CardTitle className="text-lime-400">Dinâmica</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-300 text-sm">{analysis.dynamics}</p>
          </CardContent>
        </Card>

        <Card className="bg-gray-900 border-gray-800">
          <CardHeader>
            <CardTitle className="text-lime-400">Técnicas de Composição</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-300 text-sm">{analysis.composition_techniques}</p>
          </CardContent>
        </Card>
      </div>

      {/* Influences */}
      <Card className="bg-gray-900 border-gray-800">
        <CardHeader>
          <CardTitle className="text-lime-400">Influências e Contexto</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-300 leading-relaxed">{analysis.influences}</p>
        </CardContent>
      </Card>
    </>
  );
}
