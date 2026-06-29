'use client';

import { useState, useEffect } from 'react';
import {
  Music,
  Plus,
  Download,
  Upload,
  Copy,
  Check,
  RefreshCw,
  Save,
  FileJson,
  Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';
import { CompositionPlanSchemaType, Section } from '@/lib/validation/music-api';
import { TagInput } from '@/components/ui/tag-input';
import { SectionEditor } from './section-editor';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { StyleSelector } from './style-selector';

// Finetunes curados disponíveis via ElevenLabs
const CURATED_FINETUNES = [
  { id: '', label: 'Nenhum (modelo padrão)' },
  { id: 'afro_house', label: 'Afro House Beats' },
  { id: 'reggaeton', label: 'Reggaeton' },
  { id: 'arabic_groove', label: 'Arabic Groove' },
  { id: '70s_cambodian_rock', label: '70s Cambodian Rock' },
  { id: '80s_nu_disco', label: '80s Nu-Disco Revival' },
  { id: 'mozart_symphony', label: 'Mozart-Style Symphony' },
];

export interface CompositionPlan {
  model_id: string;
  finetune_id?: string;
  composition_plan: CompositionPlanSchemaType;
}

interface CompositionPlanEditorProps {
  initialPlan?: CompositionPlan;
  onGenerate?: (plan: CompositionPlan) => void;
  isGenerating?: boolean;
  progress?: number;
}

const DEFAULT_SECTION: Section = {
  section_name: 'Nova Seção',
  positive_local_styles: [],
  negative_local_styles: [],
  duration_ms: 30000,
  lines: []
};

const DEFAULT_PLAN: CompositionPlan = {
  model_id: 'music_v1',
  composition_plan: {
    positive_global_styles: [],
    negative_global_styles: [],
    sections: [{ ...DEFAULT_SECTION }]
  }
};

export function CompositionPlanEditor({
  initialPlan,
  onGenerate,
  isGenerating,
  progress
}: CompositionPlanEditorProps) {
  const [plan, setPlan] = useState<CompositionPlan>(initialPlan || DEFAULT_PLAN);
  const [copied, setCopied] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    if (initialPlan) {
      setPlan(initialPlan);
    }
  }, [initialPlan]);

  const updatePlan = (updates: Partial<CompositionPlan>) => {
    setPlan((prev) => ({ ...prev, ...updates }));
    setHasChanges(true);
  };

  const updateCompositionPlan = (updates: Partial<CompositionPlanSchemaType>) => {
    setPlan((prev) => ({
      ...prev,
      composition_plan: { ...prev.composition_plan, ...updates }
    }));
    setHasChanges(true);
  };

  const updateSection = (index: number, updatedSection: Section) => {
    const newSections = [...plan.composition_plan.sections];
    newSections[index] = updatedSection;
    updateCompositionPlan({ sections: newSections });
  };

  const addSection = () => {
    const newSections = [...plan.composition_plan.sections, { ...DEFAULT_SECTION }];
    updateCompositionPlan({ sections: newSections });
    toast.success('Nova seção adicionada');
  };

  const deleteSection = (index: number) => {
    if (plan.composition_plan.sections.length === 1) {
      toast.error('Você precisa ter pelo menos uma seção');
      return;
    }
    const newSections = plan.composition_plan.sections.filter((_, i) => i !== index);
    updateCompositionPlan({ sections: newSections });
    toast.success('Seção removida');
  };

  const moveSectionUp = (index: number) => {
    if (index === 0) return;
    const newSections = [...plan.composition_plan.sections];
    [newSections[index - 1], newSections[index]] = [
      newSections[index],
      newSections[index - 1]
    ];
    updateCompositionPlan({ sections: newSections });
  };

  const moveSectionDown = (index: number) => {
    if (index === plan.composition_plan.sections.length - 1) return;
    const newSections = [...plan.composition_plan.sections];
    [newSections[index], newSections[index + 1]] = [
      newSections[index + 1],
      newSections[index]
    ];
    updateCompositionPlan({ sections: newSections });
  };

  const handleImportJSON = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;

      try {
        const text = await file.text();
        const imported = JSON.parse(text);

        // Validate structure
        if (!imported.composition_plan || !imported.composition_plan.sections) {
          throw new Error('JSON inválido: estrutura incorreta');
        }

        setPlan(imported);
        setHasChanges(false);
        toast.success('JSON importado com sucesso!');
      } catch (error) {
        toast.error('Erro ao importar JSON: ' + (error instanceof Error ? error.message : 'Erro desconhecido'));
      }
    };
    input.click();
  };

  const handleExportJSON = () => {
    const jsonString = JSON.stringify(plan, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `composition-plan-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('JSON exportado!');
  };

  const handleCopyJSON = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(plan, null, 2));
      setCopied(true);
      toast.success('JSON copiado!');
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      toast.error('Erro ao copiar JSON');
    }
  };

  const handleSave = () => {
    setHasChanges(false);
    toast.success('Alterações salvas!');
  };

  const handleGenerate = () => {
    if (onGenerate) {
      onGenerate(plan);
      setHasChanges(false);
    }
  };

  const totalDuration = plan.composition_plan.sections.reduce(
    (acc, section) => acc + section.duration_ms,
    0
  );

  return (
    <div className="w-full max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-gray-950 rounded-xl p-6 border border-gray-800">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-3xl font-bold text-white mb-2 flex items-center gap-3">
              <span className="text-lime-400">🎼</span>
              Editor de Composition Plan
            </h2>
            <p className="text-gray-400">
              Configure cada parâmetro da sua música - ElevenLabs Music API
            </p>
          </div>
          <div className="text-right">
            <div className="text-xs text-gray-500 uppercase tracking-wider mb-1">Metadata</div>
            <div className="text-sm text-gray-300 space-y-1">
              <div>Duração Total: {(totalDuration / 1000).toFixed(1)}s</div>
              <div>Seções: {plan.composition_plan.sections.length}</div>
              {hasChanges && (
                <div className="text-yellow-400 flex items-center gap-1">
                  <div className="w-2 h-2 bg-yellow-400 rounded-full animate-pulse" />
                  Alterações não salvas
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Model ID + Finetune */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">Model ID</label>
            <Input
              value={plan.model_id}
              onChange={(e) => updatePlan({ model_id: e.target.value })}
              className="bg-gray-900 border-gray-700"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-lime-400" />
              Finetune (estilo curado)
            </label>
            <select
              value={plan.finetune_id ?? ''}
              onChange={(e) => updatePlan({ finetune_id: e.target.value || undefined })}
              className="w-full bg-gray-900 border border-gray-700 rounded-md px-3 py-2 text-sm text-white focus:border-lime-500 focus:outline-none"
            >
              {CURATED_FINETUNES.map((f) => (
                <option key={f.id} value={f.id}>{f.label}</option>
              ))}
            </select>
            {plan.finetune_id && (
              <p className="text-xs text-lime-400/70 mt-1">✓ Finetune aplicado ao estilo global</p>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-2">
          <Button
            onClick={handleImportJSON}
            variant="outline"
            className="flex items-center gap-2"
          >
            <Upload className="w-4 h-4" />
            Importar JSON
          </Button>
          <Button
            onClick={handleExportJSON}
            variant="outline"
            className="flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            Exportar JSON
          </Button>
          <Button
            onClick={handleCopyJSON}
            variant="outline"
            className="flex items-center gap-2"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4" />
                Copiado!
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                Copiar JSON
              </>
            )}
          </Button>
          {hasChanges && (
            <Button
              onClick={handleSave}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700"
            >
              <Save className="w-4 h-4" />
              Salvar
            </Button>
          )}
        </div>
      </div>

      {/* Global Styles */}
      <div className="bg-gray-950 rounded-xl p-6 border border-gray-800 space-y-4">
        <h3 className="text-xl font-bold text-white mb-4">
          🎨 Estilos Globais
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium text-lime-400">
                ✅ Estilos Positivos Globais
              </label>
              <StyleSelector
                onSelect={(style) => {
                  if (!plan.composition_plan.positive_global_styles.includes(style)) {
                    updateCompositionPlan({
                      positive_global_styles: [...plan.composition_plan.positive_global_styles, style]
                    });
                  }
                }}
                variant="positive"
              />
            </div>
            <TagInput
              tags={plan.composition_plan.positive_global_styles}
              onChange={(tags) => updateCompositionPlan({ positive_global_styles: tags })}
              placeholder="Ex: melodic techno, 128 bpm, atmospheric..."
              variant="positive"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium text-red-400">
                🚫 Estilos Negativos Globais
              </label>
              <StyleSelector
                onSelect={(style) => {
                  if (!plan.composition_plan.negative_global_styles.includes(style)) {
                    updateCompositionPlan({
                      negative_global_styles: [...plan.composition_plan.negative_global_styles, style]
                    });
                  }
                }}
                variant="negative"
              />
            </div>
            <TagInput
              tags={plan.composition_plan.negative_global_styles}
              onChange={(tags) => updateCompositionPlan({ negative_global_styles: tags })}
              placeholder="Ex: vocals, acoustic, rock..."
              variant="negative"
            />
          </div>
        </div>
      </div>

      {/* Sections */}
      <div className="bg-gray-950 rounded-xl p-6 border border-gray-800">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-bold text-white">
            📑 Seções da Música ({plan.composition_plan.sections.length})
          </h3>
          <Button
            onClick={addSection}
            className="flex items-center gap-2 bg-lime-400 hover:bg-lime-500 text-black"
          >
            <Plus className="w-4 h-4" />
            Adicionar Seção
          </Button>
        </div>

        <div className="space-y-4">
          {plan.composition_plan.sections.map((section, index) => (
            <SectionEditor
              key={index}
              section={section}
              index={index}
              onChange={(updatedSection) => updateSection(index, updatedSection)}
              onDelete={() => deleteSection(index)}
              onMoveUp={() => moveSectionUp(index)}
              onMoveDown={() => moveSectionDown(index)}
              canMoveUp={index > 0}
              canMoveDown={index < plan.composition_plan.sections.length - 1}
            />
          ))}
        </div>
      </div>

      {/* Generate Button */}
      {onGenerate && (
        <div className="bg-gray-950 rounded-xl p-6 border border-gray-800">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-white mb-1">
                Pronto para gerar música?
              </h3>
              <p className="text-sm text-gray-400">
                Seu plano está configurado e pronto para ser enviado à ElevenLabs API
              </p>
            </div>
            <Button
              onClick={handleGenerate}
              disabled={isGenerating}
              className="flex items-center gap-2 px-8 py-6 bg-lime-400 hover:bg-lime-500 text-black text-lg font-bold"
            >
              {isGenerating ? (
                <>
                  <RefreshCw className="w-5 h-5 animate-spin" />
                  Gerando... {Math.round(progress || 0)}%
                </>
              ) : (
                <>
                  <Music className="w-5 h-5" />
                  Gerar Música
                </>
              )}
            </Button>
          </div>
        </div>
      )}

      {/* JSON Preview */}
      <div className="bg-gray-950 rounded-xl p-6 border border-gray-800">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <FileJson className="w-5 h-5" />
            Prévia JSON (ElevenLabs API Format)
          </h3>
        </div>
        <div className="bg-gray-900 rounded-lg p-4 max-h-[400px] overflow-y-auto">
          <pre className="text-xs text-gray-300 whitespace-pre-wrap font-mono">
            {JSON.stringify(plan, null, 2)}
          </pre>
        </div>
      </div>
    </div>
  );
}
