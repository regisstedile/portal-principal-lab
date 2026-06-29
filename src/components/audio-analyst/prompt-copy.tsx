'use client';

import React, { useState } from 'react';
import { Copy, Check, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface PromptCopyProps {
  prompt: string;
  className?: string;
  onRemix?: (prompt: string) => void;
}

export function PromptCopy({ prompt, className, onRemix }: PromptCopyProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  const handleRemix = () => {
    if (onRemix) {
      onRemix(prompt);
    }
  };

  return (
    <div className={className}>
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-lg font-semibold text-white">Reverse-Engineered Prompt</h3>
        <div className="flex gap-2">
          {onRemix && (
            <Button
              onClick={handleRemix}
              size="sm"
              variant="outline"
              className="flex items-center gap-2 border-lime-600 text-lime-400 hover:bg-lime-400/10"
            >
              <Sparkles className="w-4 h-4" />
              Remix Style
            </Button>
          )}
          <Button
            onClick={handleCopy}
            size="sm"
            variant="outline"
            className="flex items-center gap-2 border-gray-600 text-gray-300 hover:bg-gray-700"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-green-400" /> Copied
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" /> Copy Prompt
              </>
            )}
          </Button>
        </div>
      </div>
      <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
        <pre className="text-gray-300 whitespace-pre-wrap font-mono text-sm overflow-x-auto">
          {prompt}
        </pre>
      </div>
    </div>
  );
}