'use client';

import { motion } from 'framer-motion';

interface ProgressBarProps {
  currentStep: number;
  totalSteps: number;
  percentage: number;
}

export function ProgressBar({ currentStep, totalSteps, percentage }: ProgressBarProps) {
  return (
    <div className="w-full mb-10">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-gray-400 uppercase tracking-wider">
            Etapa
          </span>
          <span className="text-sm font-bold text-white">
            {currentStep + 1}
          </span>
          <span className="text-sm text-gray-600">de</span>
          <span className="text-sm font-bold text-gray-400">{totalSteps}</span>
        </div>
        <motion.span
          key={percentage}
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-sm font-bold text-lime-400 tabular-nums"
        >
          {percentage}%
        </motion.span>
      </div>

      {/* Track */}
      <div className="w-full h-1.5 bg-gray-800/80 rounded-full overflow-hidden">
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-lime-400 via-emerald-400 to-lime-500 shadow-[0_0_8px_rgba(163,230,53,0.5)]"
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
        />
      </div>

      {/* Step dots */}
      <div className="flex justify-between mt-2 px-0.5">
        {Array.from({ length: totalSteps }).map((_, i) => (
          <motion.div
            key={i}
            animate={{
              scale: i === currentStep ? 1.4 : i < currentStep ? 1 : 0.8,
              opacity: i <= currentStep ? 1 : 0.3,
            }}
            transition={{ duration: 0.2 }}
            className={`w-1 h-1 rounded-full
              ${i < currentStep ? 'bg-lime-400'
              : i === currentStep ? 'bg-lime-300'
              : 'bg-gray-700'}`}
          />
        ))}
      </div>
    </div>
  );
}
