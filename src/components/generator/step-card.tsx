'use client';

import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { StepOption } from '@/lib/generator-data';

interface StepCardProps {
  option: StepOption;
  isSelected: boolean;
  onSelect: () => void;
}

export function StepCard({ option, isSelected, onSelect }: StepCardProps) {
  return (
    <motion.button
      onClick={onSelect}
      whileHover={{ scale: 1.03, y: -2 }}
      whileTap={{ scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 400, damping: 20 }}
      className={`
        relative w-full p-6 rounded-2xl border-2 transition-all duration-200
        flex flex-col items-center justify-center gap-3 min-h-[150px]
        backdrop-blur-sm overflow-hidden
        ${isSelected
          ? 'border-lime-400 bg-lime-400/10 shadow-[0_0_24px_rgba(163,230,53,0.2)]'
          : 'border-gray-700/60 bg-gray-800/40 hover:border-gray-500/80 hover:bg-gray-800/60'
        }
      `}
    >
      {/* Glow background when selected */}
      {isSelected && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="absolute inset-0 bg-gradient-to-br from-lime-400/5 to-emerald-500/10 pointer-events-none"
        />
      )}

      {/* Checkmark */}
      {isSelected && (
        <motion.div
          initial={{ scale: 0, rotate: -45 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 500, damping: 25 }}
          className="absolute top-3 right-3 w-6 h-6 bg-lime-400 rounded-full flex items-center justify-center shadow-glow"
        >
          <Check className="w-3.5 h-3.5 text-black" strokeWidth={3} />
        </motion.div>
      )}

      {/* Icon */}
      <motion.div
        animate={{ scale: isSelected ? 1.15 : 1 }}
        transition={{ type: 'spring', stiffness: 400 }}
        className="text-4xl select-none"
      >
        {option.icon}
      </motion.div>

      {/* Text */}
      <div className="text-center relative z-10">
        <div className={`font-semibold text-base mb-0.5 transition-colors
          ${isSelected ? 'text-lime-300' : 'text-white'}`}>
          {option.label}
        </div>
        <div className="text-sm text-gray-400">{option.subtitle}</div>
      </div>
    </motion.button>
  );
}
