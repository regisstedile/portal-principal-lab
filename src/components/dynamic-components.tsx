'use client';

import { lazy, Suspense } from 'react';
import dynamic from 'next/dynamic';

// Dynamic imports para componentes pesados com SSR desabilitado
export const DynamicScriptGeneratorModal = dynamic(
  () => import('./generator/script-generator-modal').then(mod => mod.ScriptGeneratorModal),
  {
    ssr: false,
    loading: () => <div className="p-4">Carregando gerador de roteiro...</div>
  }
);

export const DynamicLyricsGeneratorModal = dynamic(
  () => import('./music-generator/lyrics-generator-modal').then(mod => mod.LyricsGeneratorModal),
  {
    ssr: false,
    loading: () => <div className="p-4">Carregando gerador de letras...</div>
  }
);

// Dynamic imports para componentes que podem ser pesados
export const DynamicPlanEditor = dynamic(
  () => import('./music-generator/plan-editor').then(mod => mod.PlanEditor),
  {
    ssr: false,
    loading: () => <div className="min-h-screen bg-gray-950 flex items-center justify-center">Carregando editor de plano...</div>
  }
);

export const DynamicMusicPlayer = dynamic(
  () => import('./music-generator/music-player').then(mod => mod.MusicPlayer),
  {
    ssr: false,
    loading: () => <div className="min-h-screen bg-gray-950 flex items-center justify-center">Carregando player de música...</div>
  }
);

export const DynamicCharacterSummary = dynamic(
  () => import('./generator/character-summary').then(mod => mod.CharacterSummary),
  {
    ssr: false,
    loading: () => <div className="min-h-screen bg-gray-950 flex items-center justify-center">Carregando resumo do personagem...</div>
  }
);

export const DynamicPromptGenerator = dynamic(
  () => import('./generator/prompt-generator').then(mod => mod.PromptGenerator),
  {
    ssr: false,
    loading: () => <div className="min-h-screen bg-gray-950 flex items-center justify-center">Gerando prompt...</div>
  }
);