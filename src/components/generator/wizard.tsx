'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight, Sparkles, Home } from 'lucide-react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { useGeneratorState } from '@/hooks/use-generator-state';
import { allSteps, TOTAL_STEPS } from '@/lib/generator-data';
import { ProgressBar } from './progress-bar';
import { StepCard } from './step-card';
import { DynamicCharacterSummary, DynamicPromptGenerator, DynamicScriptGeneratorModal } from '@/components/dynamic-components';

export function Wizard() {
  const { state, setSelection, nextStep, previousStep, reset, getProgress, hasSelection } =
    useGeneratorState();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [scriptText, setScriptText] = useState('');

  if (state.currentStep >= allSteps.length) {
    return <DynamicPromptGenerator selections={state.selections} onReset={reset} />;
  }

  const currentStepData   = allSteps[state.currentStep];
  const currentSelection  = state.selections[currentStepData?.key as keyof typeof state.selections];
  const isScriptStep      = currentStepData?.key === 'roteiro';
  const canProceed        = isScriptStep ? scriptText.trim().length > 0 : hasSelection(currentStepData?.key);
  const isLastStep        = state.currentStep === allSteps.length - 1;

  const wordCount = scriptText.trim().split(/\s+/).filter(Boolean).length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-gray-950 text-white pb-36">
      {/* Ambient blobs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-80 h-80 bg-lime-400/5 rounded-full blur-3xl" />
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-purple-400/5 rounded-full blur-3xl" />
      </div>

      <div className="max-w-5xl mx-auto px-6 py-10 relative z-10">
        {/* Header */}
        <div className="flex items-start justify-between mb-10">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="text-3xl">🎥</span>
              <h1 className="text-2xl md:text-3xl font-bold leading-tight">
                Gerador de Personagens
                <span className="text-lime-400"> VEO-3</span>
              </h1>
            </div>
            <p className="text-sm text-gray-500">
              Desenvolvido por{' '}
              <span className="text-lime-400 font-medium">@jeff.ecom</span>{' '}
              para membros da Comunidade ECOM e Genius
            </p>
          </div>
          <Link
            href="/"
            className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-300 transition-colors mt-1"
          >
            <Home className="w-3.5 h-3.5" />
            Home
          </Link>
        </div>

        <ProgressBar
          currentStep={state.currentStep}
          totalSteps={TOTAL_STEPS}
          percentage={getProgress()}
        />

        {/* Step title */}
        <AnimatePresence mode="wait">
          {currentStepData && (
            <motion.div
              key={state.currentStep}
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.25 }}
              className="mb-8"
            >
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-xl bg-gray-800/80 border border-gray-700/60 flex items-center justify-center text-xl">
                  {currentStepData.icon}
                </div>
                <h2 className="text-xl md:text-2xl font-bold text-white">
                  {currentStepData.title}
                </h2>
              </div>
              <p className="text-gray-400 pl-[52px]">{currentStepData.question}</p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Script step */}
        {isScriptStep ? (
          <AnimatePresence mode="wait">
            <motion.div
              key="script"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-8 space-y-4"
            >
              <div className="flex justify-end">
                <button
                  onClick={() => setIsModalOpen(true)}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-lime-400 text-black font-semibold text-sm hover:bg-lime-300 transition-colors shadow-[0_0_12px_rgba(163,230,53,0.3)]"
                >
                  <Sparkles className="w-4 h-4" />
                  Gerar Roteiro de 8s
                </button>
              </div>

              <textarea
                value={scriptText}
                onChange={(e) => {
                  setScriptText(e.target.value);
                  setSelection('roteiro', e.target.value);
                }}
                placeholder="Digite o que o apresentador vai falar... Ou clique em 'Gerar Roteiro de 8s' para criar com IA"
                className="w-full h-48 px-5 py-4 bg-gray-800/60 backdrop-blur-sm border border-gray-700/60 rounded-2xl text-white placeholder-gray-600 focus:outline-none focus:border-lime-400/60 transition-colors resize-none text-sm leading-relaxed"
              />

              <div className="flex items-center justify-between px-1">
                <p className="text-xs text-gray-500">💡 Ideal: 20–30 palavras para vídeos de 8s</p>
                <span className={`text-xs font-semibold tabular-nums
                  ${wordCount >= 20 && wordCount <= 30 ? 'text-lime-400'
                  : wordCount > 0 ? 'text-yellow-400'
                  : 'text-gray-500'}`}>
                  {wordCount} palavras
                  {wordCount >= 20 && wordCount <= 30 && ' ✓'}
                </span>
              </div>
            </motion.div>
          </AnimatePresence>
        ) : (
          /* Options grid */
          currentStepData && (
            <AnimatePresence mode="wait">
              <motion.div
                key={state.currentStep}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.25, staggerChildren: 0.05 }}
                className={`grid gap-3 mb-8
                  ${currentStepData.options.length <= 2
                    ? 'grid-cols-1 sm:grid-cols-2 max-w-xl mx-auto'
                    : currentStepData.options.length <= 3
                    ? 'grid-cols-1 sm:grid-cols-3'
                    : 'grid-cols-2 sm:grid-cols-2 lg:grid-cols-4'}`}
              >
                {currentStepData.options.map((option, i) => (
                  <motion.div
                    key={option.id}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.04 }}
                  >
                    <StepCard
                      option={option}
                      isSelected={currentSelection === option.id}
                      onSelect={() => setSelection(currentStepData.key, option.id)}
                    />
                  </motion.div>
                ))}
              </motion.div>
            </AnimatePresence>
          )
        )}

        {/* Navigation */}
        <div className="flex items-center justify-between pt-2">
          <button
            onClick={previousStep}
            disabled={state.currentStep === 0}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-gray-700/60 bg-gray-800/40 text-gray-300 font-medium text-sm disabled:opacity-30 disabled:cursor-not-allowed hover:border-gray-600 hover:bg-gray-800/60 transition-all"
          >
            <ChevronLeft className="w-4 h-4" />
            Anterior
          </button>

          <motion.button
            onClick={nextStep}
            disabled={!canProceed}
            whileHover={canProceed ? { scale: 1.03 } : {}}
            whileTap={canProceed ? { scale: 0.97 } : {}}
            className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-semibold text-sm transition-all
              ${canProceed
                ? 'bg-lime-400 text-black hover:bg-lime-300 shadow-[0_0_16px_rgba(163,230,53,0.3)]'
                : 'bg-gray-700/50 text-gray-500 cursor-not-allowed'}`}
          >
            {isLastStep ? (
              <>
                <Sparkles className="w-4 h-4" />
                Gerar Prompt VEO-3
              </>
            ) : (
              <>
                Próximo
                <ChevronRight className="w-4 h-4" />
              </>
            )}
          </motion.button>
        </div>
      </div>

      <DynamicCharacterSummary selections={state.selections} steps={allSteps} onReset={reset} />

      <DynamicScriptGeneratorModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onGenerate={(text) => {
          setScriptText(text);
          setSelection('roteiro', text);
        }}
        selections={state.selections}
      />
    </div>
  );
}
