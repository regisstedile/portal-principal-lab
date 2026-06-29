'use client';

import { useState } from 'react';
import { ChevronDown, ChevronUp, Trash2, GripVertical, Plus, X, Lightbulb } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { TagInput } from '@/components/ui/tag-input';
import { Section } from '@/lib/validation/music-api';
import { StyleSelector } from './style-selector';

// ── Stems / Prompt Helper ─────────────────────────────────────────────────────
const STEM_TEMPLATES = [
  { label: 'Solo Piano', value: 'solo piano in C minor, expressive and melancholic' },
  { label: 'A Cappella', value: 'a cappella female vocals, pure and clear, no instruments' },
  { label: 'Solo Guitar', value: 'solo electric guitar, clean tone, melodic lead' },
  { label: 'Bass Only', value: 'solo bass line, deep and groovy, no other instruments' },
  { label: 'Drum Stem', value: 'drums only, tight and punchy, no melodic elements' },
  { label: 'Synth Pad', value: 'atmospheric synth pad only, lush and evolving, no percussion' },
];

function StemsHelper({ onInsert }: { onInsert: (line: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border border-gray-700/50 rounded-lg overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-3 py-2 bg-gray-800/40 text-xs text-gray-400 hover:text-gray-200 transition-colors"
      >
        <span className="flex items-center gap-1.5">
          <Lightbulb className="w-3.5 h-3.5 text-lime-400" />
          Dicas de Stems — isolar instrumentos / vocais
        </span>
        {open ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
      </button>
      {open && (
        <div className="p-3 bg-gray-900/40 space-y-2">
          <p className="text-xs text-gray-500 mb-2">
            Clique para inserir nas descrições. Use <code className="text-lime-400">"solo"</code> + instrumento ou <code className="text-lime-400">"a cappella"</code> + vocal para stems isolados.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
            {STEM_TEMPLATES.map((t) => (
              <button
                key={t.label}
                type="button"
                onClick={() => onInsert(t.value)}
                className="text-left px-2 py-1.5 rounded bg-gray-800 border border-gray-700/50 hover:border-lime-500/40 transition-colors"
              >
                <p className="text-xs font-medium text-white">{t.label}</p>
                <p className="text-xs text-gray-600 truncate">{t.value.substring(0, 32)}…</p>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

interface SectionEditorProps {
  section: Section;
  index: number;
  onChange: (updatedSection: Section) => void;
  onDelete: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  canMoveUp: boolean;
  canMoveDown: boolean;
}

export function SectionEditor({
  section,
  index,
  onChange,
  onDelete,
  onMoveUp,
  onMoveDown,
  canMoveUp,
  canMoveDown
}: SectionEditorProps) {
  const [isExpanded, setIsExpanded] = useState(index === 0);
  const [lineInput, setLineInput] = useState('');

  const updateField = (field: keyof Section, value: any) => {
    onChange({ ...section, [field]: value });
  };

  const addLine = () => {
    if (lineInput.trim()) {
      updateField('lines', [...section.lines, lineInput.trim()]);
      setLineInput('');
    }
  };

  const removeLine = (indexToRemove: number) => {
    updateField('lines', section.lines.filter((_, i) => i !== indexToRemove));
  };

  const updateLine = (index: number, value: string) => {
    const newLines = [...section.lines];
    newLines[index] = value;
    updateField('lines', newLines);
  };

  const durationSeconds = Math.floor(section.duration_ms / 1000);

  return (
    <div className="bg-gray-900 rounded-lg border border-gray-800 overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-2 p-4 bg-gray-900/50 border-b border-gray-800">
        <button
          type="button"
          className="text-gray-500 hover:text-gray-300 cursor-grab active:cursor-grabbing"
        >
          <GripVertical className="w-5 h-5" />
        </button>

        <div className="flex-1 flex items-center gap-3">
          <span className="text-sm text-gray-500 font-mono">#{index + 1}</span>
          <span className="font-bold text-white">{section.section_name}</span>
          <span className="text-xs text-gray-500">
            {durationSeconds}s ({section.duration_ms}ms)
          </span>
        </div>

        <div className="flex items-center gap-1">
          {onMoveUp && (
            <button
              type="button"
              onClick={onMoveUp}
              disabled={!canMoveUp}
              className="p-1 text-gray-500 hover:text-gray-300 disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <ChevronUp className="w-4 h-4" />
            </button>
          )}
          {onMoveDown && (
            <button
              type="button"
              onClick={onMoveDown}
              disabled={!canMoveDown}
              className="p-1 text-gray-500 hover:text-gray-300 disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-1 text-gray-400 hover:text-gray-200"
          >
            {isExpanded ? (
              <ChevronUp className="w-5 h-5" />
            ) : (
              <ChevronDown className="w-5 h-5" />
            )}
          </button>
          <button
            type="button"
            onClick={onDelete}
            className="p-1 text-red-400 hover:text-red-300 ml-2"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Content */}
      {isExpanded && (
        <div className="p-4 space-y-4">
          {/* Section Name */}
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">
              Nome da Seção
            </label>
            <Input
              value={section.section_name}
              onChange={(e) => updateField('section_name', e.target.value)}
              placeholder="Ex: Intro, Build-up, Drop..."
              className="bg-gray-950 border-gray-700"
            />
          </div>

          {/* Duration */}
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">
              Duração (ms)
            </label>
            <div className="flex items-center gap-3">
              <Input
                type="number"
                value={section.duration_ms}
                onChange={(e) => updateField('duration_ms', parseInt(e.target.value) || 0)}
                min={1000}
                step={1000}
                className="bg-gray-950 border-gray-700"
              />
              <span className="text-sm text-gray-500">
                = {durationSeconds} segundos
              </span>
            </div>
            <input
              type="range"
              min={5000}
              max={120000}
              step={5000}
              value={section.duration_ms}
              onChange={(e) => updateField('duration_ms', parseInt(e.target.value))}
              className="w-full mt-2 accent-lime-400"
            />
          </div>

          {/* Positive Styles */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium text-lime-400">
                ✅ Estilos Positivos (Características Desejadas)
              </label>
              <StyleSelector
                onSelect={(style) => {
                  if (!section.positive_local_styles.includes(style)) {
                    updateField('positive_local_styles', [...section.positive_local_styles, style]);
                  }
                }}
                variant="positive"
              />
            </div>
            <TagInput
              tags={section.positive_local_styles}
              onChange={(tags) => updateField('positive_local_styles', tags)}
              placeholder="Ex: atmospheric, melodic..."
              variant="positive"
            />
          </div>

          {/* Negative Styles */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium text-red-400">
                🚫 Estilos Negativos (Características a Evitar)
              </label>
              <StyleSelector
                onSelect={(style) => {
                  if (!section.negative_local_styles.includes(style)) {
                    updateField('negative_local_styles', [...section.negative_local_styles, style]);
                  }
                }}
                variant="negative"
              />
            </div>
            <TagInput
              tags={section.negative_local_styles}
              onChange={(tags) => updateField('negative_local_styles', tags)}
              placeholder="Ex: aggressive, chaotic..."
              variant="negative"
            />
          </div>

          {/* Stems Helper */}
          <StemsHelper onInsert={(line) => updateField('lines', [...section.lines, line])} />

          {/* Lines (Descriptions) */}
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">
              Descrições Detalhadas ({section.lines.length})
            </label>
            <div className="space-y-2">
              {section.lines.map((line, lineIndex) => (
                <div key={lineIndex} className="flex gap-2">
                  <Textarea
                    value={line}
                    onChange={(e) => updateLine(lineIndex, e.target.value)}
                    className="bg-gray-950 border-gray-700 resize-none"
                    rows={2}
                  />
                  <button
                    type="button"
                    onClick={() => removeLine(lineIndex)}
                    className="p-2 text-red-400 hover:text-red-300 h-fit"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
              <div className="flex gap-2">
                <Textarea
                  value={lineInput}
                  onChange={(e) => setLineInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && e.ctrlKey) {
                      addLine();
                    }
                  }}
                  placeholder="Adicionar nova descrição (Ctrl+Enter para adicionar)..."
                  className="bg-gray-950 border-gray-700 resize-none"
                  rows={2}
                />
                <button
                  type="button"
                  onClick={addLine}
                  disabled={!lineInput.trim()}
                  className="p-2 bg-lime-400 text-black rounded hover:bg-lime-500 disabled:opacity-30 disabled:cursor-not-allowed h-fit"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
