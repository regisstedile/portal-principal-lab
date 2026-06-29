'use client';

import { useState } from 'react';
import { Bookmark, Star, Trash2, Edit2, X, Save, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { usePresets } from '@/hooks/use-presets';
import type { MusicPreset, GeneratorSelections } from '@/lib/types/music-generator';

interface PresetsPanelProps {
  currentSelections: GeneratorSelections;
  onLoadPreset: (selections: GeneratorSelections) => void;
}

export function PresetsPanel({ currentSelections, onLoadPreset }: PresetsPanelProps) {
  const { presets, favorites, createPreset, updatePreset, deletePreset, toggleFavorite, loadPreset } = usePresets();
  const [isCreating, setIsCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({ name: '', description: '' });

  const handleCreatePreset = () => {
    if (!formData.name.trim()) {
      toast.error('Por favor, dê um nome ao preset');
      return;
    }

    createPreset(currentSelections, formData.name.trim(), formData.description.trim() || undefined);
    toast.success(`Preset "${formData.name}" salvo com sucesso!`);
    setFormData({ name: '', description: '' });
    setIsCreating(false);
  };

  const handleUpdatePreset = (preset: MusicPreset) => {
    if (!formData.name.trim()) {
      toast.error('O nome não pode estar vazio');
      return;
    }

    updatePreset(preset.id, {
      name: formData.name.trim(),
      description: formData.description.trim() || undefined,
    });
    toast.success('Preset atualizado!');
    setEditingId(null);
    setFormData({ name: '', description: '' });
  };

  const handleDeletePreset = (id: string, name: string) => {
    if (confirm(`Tem certeza que deseja excluir "${name}"?`)) {
      deletePreset(id);
      toast.success('Preset excluído');
    }
  };

  const handleLoadPreset = (id: string) => {
    const selections = loadPreset(id);
    if (selections) {
      onLoadPreset(selections);
      toast.success('Preset carregado!');
    }
  };

  const startEditing = (preset: MusicPreset) => {
    setEditingId(preset.id);
    setFormData({ name: preset.name, description: preset.description || '' });
  };

  const cancelEditing = () => {
    setEditingId(null);
    setFormData({ name: '', description: '' });
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bookmark className="w-5 h-5 text-lime-400" />
          <h3 className="text-lg font-bold text-white">Meus Presets</h3>
          <span className="text-sm text-gray-500">({presets.length})</span>
        </div>
        <button
          onClick={() => setIsCreating(!isCreating)}
          className="px-3 py-1.5 bg-lime-400 text-black font-medium rounded-lg hover:bg-lime-300 transition-colors flex items-center gap-2 text-sm"
        >
          {isCreating ? (
            <>
              <X className="w-4 h-4" />
              Cancelar
            </>
          ) : (
            <>
              <Plus className="w-4 h-4" />
              Novo Preset
            </>
          )}
        </button>
      </div>

      {/* Create Form */}
      {isCreating && (
        <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700 space-y-3">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Nome do Preset *
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Ex: Deep House Noturno"
              className="w-full px-3 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-lime-400"
              autoFocus
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Descrição (opcional)
            </label>
            <input
              type="text"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Ex: Para sets de madrugada"
              className="w-full px-3 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-lime-400"
            />
          </div>
          <div className="text-xs text-gray-500 bg-gray-900/50 p-2 rounded border border-gray-800">
            <strong>Configuração atual:</strong> {currentSelections.genre} · {currentSelections.vibe} · {currentSelections.bpm} · {currentSelections.duration}s
          </div>
          <button
            onClick={handleCreatePreset}
            className="w-full py-2 bg-lime-400 text-black font-medium rounded-lg hover:bg-lime-300 transition-colors flex items-center justify-center gap-2"
          >
            <Save className="w-4 h-4" />
            Salvar Preset
          </button>
        </div>
      )}

      {/* Favorites Section */}
      {favorites.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm font-semibold text-gray-400 flex items-center gap-2">
            <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
            Favoritos
          </h4>
          <div className="space-y-2">
            {favorites.map((preset) => (
              <PresetCard
                key={preset.id}
                preset={preset}
                isEditing={editingId === preset.id}
                formData={formData}
                onFormChange={setFormData}
                onLoad={handleLoadPreset}
                onToggleFavorite={toggleFavorite}
                onStartEdit={startEditing}
                onSaveEdit={handleUpdatePreset}
                onCancelEdit={cancelEditing}
                onDelete={handleDeletePreset}
              />
            ))}
          </div>
        </div>
      )}

      {/* All Presets */}
      {presets.filter(p => !p.isFavorite).length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm font-semibold text-gray-400">Todos os Presets</h4>
          <div className="space-y-2">
            {presets
              .filter((p) => !p.isFavorite)
              .map((preset) => (
                <PresetCard
                  key={preset.id}
                  preset={preset}
                  isEditing={editingId === preset.id}
                  formData={formData}
                  onFormChange={setFormData}
                  onLoad={handleLoadPreset}
                  onToggleFavorite={toggleFavorite}
                  onStartEdit={startEditing}
                  onSaveEdit={handleUpdatePreset}
                  onCancelEdit={cancelEditing}
                  onDelete={handleDeletePreset}
                />
              ))}
          </div>
        </div>
      )}

      {/* Empty State */}
      {presets.length === 0 && !isCreating && (
        <div className="text-center py-8 text-gray-500">
          <Bookmark className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p className="text-sm">Nenhum preset salvo ainda</p>
          <p className="text-xs mt-1">Clique em "Novo Preset" para começar</p>
        </div>
      )}
    </div>
  );
}

// ============================================================
// PRESET CARD COMPONENT
// ============================================================

interface PresetCardProps {
  preset: MusicPreset;
  isEditing: boolean;
  formData: { name: string; description: string };
  onFormChange: (data: { name: string; description: string }) => void;
  onLoad: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onStartEdit: (preset: MusicPreset) => void;
  onSaveEdit: (preset: MusicPreset) => void;
  onCancelEdit: () => void;
  onDelete: (id: string, name: string) => void;
}

function PresetCard({
  preset,
  isEditing,
  formData,
  onFormChange,
  onLoad,
  onToggleFavorite,
  onStartEdit,
  onSaveEdit,
  onCancelEdit,
  onDelete,
}: PresetCardProps) {
  if (isEditing) {
    return (
      <div className="bg-gray-800/50 rounded-lg p-3 border border-lime-400 space-y-2">
        <input
          type="text"
          value={formData.name}
          onChange={(e) => onFormChange({ ...formData, name: e.target.value })}
          className="w-full px-2 py-1 bg-gray-900 border border-gray-700 rounded text-white text-sm focus:outline-none focus:ring-2 focus:ring-lime-400"
        />
        <input
          type="text"
          value={formData.description}
          onChange={(e) => onFormChange({ ...formData, description: e.target.value })}
          placeholder="Descrição (opcional)"
          className="w-full px-2 py-1 bg-gray-900 border border-gray-700 rounded text-white text-sm focus:outline-none focus:ring-2 focus:ring-lime-400"
        />
        <div className="flex gap-2">
          <button
            onClick={() => onSaveEdit(preset)}
            className="flex-1 py-1.5 bg-lime-400 text-black text-sm font-medium rounded hover:bg-lime-300 transition-colors"
          >
            Salvar
          </button>
          <button
            onClick={onCancelEdit}
            className="flex-1 py-1.5 bg-gray-700 text-white text-sm font-medium rounded hover:bg-gray-600 transition-colors"
          >
            Cancelar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-800/50 rounded-lg p-3 border border-gray-700 hover:border-gray-600 transition-colors group">
      <div className="flex items-start justify-between mb-2">
        <div className="flex-1 min-w-0">
          <h5 className="font-semibold text-white truncate">{preset.name}</h5>
          {preset.description && (
            <p className="text-xs text-gray-400 truncate">{preset.description}</p>
          )}
        </div>
        <button
          onClick={() => onToggleFavorite(preset.id)}
          className="text-gray-500 hover:text-yellow-400 transition-colors ml-2"
        >
          <Star
            className={`w-4 h-4 ${preset.isFavorite ? 'fill-yellow-400 text-yellow-400' : ''}`}
          />
        </button>
      </div>

      <div className="text-xs text-gray-500 mb-3 space-y-1">
        <div className="flex items-center gap-2">
          <span className="font-medium text-gray-400">Gênero:</span>
          <span>{preset.genre}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-medium text-gray-400">Vibe:</span>
          <span>{preset.vibe}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-medium text-gray-400">BPM:</span>
          <span>{preset.bpm}</span>
          <span className="mx-1">·</span>
          <span className="font-medium text-gray-400">Duração:</span>
          <span>{preset.duration}s</span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={() => onLoad(preset.id)}
          className="flex-1 py-1.5 bg-lime-400 text-black text-sm font-medium rounded hover:bg-lime-300 transition-colors"
        >
          Carregar
        </button>
        <button
          onClick={() => onStartEdit(preset)}
          className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-700 rounded transition-colors"
          aria-label="Editar"
        >
          <Edit2 className="w-4 h-4" />
        </button>
        <button
          onClick={() => onDelete(preset.id, preset.name)}
          className="p-1.5 text-gray-400 hover:text-red-400 hover:bg-gray-700 rounded transition-colors"
          aria-label="Excluir"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
