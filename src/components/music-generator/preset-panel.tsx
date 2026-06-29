// src/components/music-generator/preset-panel.tsx
'use client';

import { useState } from 'react';
import { usePresets } from '@/hooks/use-presets';
import { MusicPreset } from '@/lib/types/music-generator';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Trash2, Save, Play, RotateCcw, Star, Edit2 } from 'lucide-react';

interface PresetPanelProps {
  currentSelections: {
    genre: string;
    vibe: string;
    bpm: string;
    duration: number;
  };
  onLoadPreset: (preset: MusicPreset) => void;
}

export function PresetPanel({ currentSelections, onLoadPreset }: PresetPanelProps) {
  const { presets, createPreset, deletePreset, toggleFavorite, favorites } = usePresets();
  const [newPresetName, setNewPresetName] = useState('');
  const [newPresetDescription, setNewPresetDescription] = useState('');

  const handleSaveCurrent = () => {
    if (!newPresetName.trim()) return;

    createPreset(
      currentSelections,
      newPresetName,
      newPresetDescription || undefined
    );

    setNewPresetName('');
    setNewPresetDescription('');
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Predefinições</h3>
        <div className="flex gap-2">
          <input
            type="text"
            value={newPresetName}
            onChange={(e) => setNewPresetName(e.target.value)}
            placeholder="Nome da predefinição..."
            className="px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-lime-400"
            onKeyDown={(e) => e.key === 'Enter' && handleSaveCurrent()}
          />
          <Button
            onClick={handleSaveCurrent}
            size="sm"
            className="bg-lime-400 text-black hover:bg-lime-500"
          >
            <Save className="w-4 h-4 mr-1" />
            Salvar
          </Button>
        </div>
      </div>

      <div className="space-y-4">
        {/* Favorites Section */}
        {favorites.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-sm font-semibold text-gray-400 flex items-center gap-2">
              <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
              Favoritos
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {favorites.map((preset) => (
                <Card key={preset.id} className="bg-gray-800 border-gray-700">
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base">{preset.name}</CardTitle>
                      <div className="flex gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 w-8 p-0"
                          onClick={() => onLoadPreset(preset)}
                          title="Carregar preset"
                        >
                          <Play className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 w-8 p-0 text-yellow-400 hover:text-yellow-300"
                          onClick={() => toggleFavorite(preset.id)}
                        >
                          <Star className="w-4 h-4 fill-current" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 w-8 p-0 text-red-400 hover:text-red-300"
                          onClick={() => deletePreset(preset.id)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                    {preset.description && (
                      <p className="text-xs text-gray-400 truncate">{preset.description}</p>
                    )}
                  </CardHeader>
                  <CardContent>
                    <div className="text-xs text-gray-400 space-y-1">
                      <div><span className="text-gray-500">Gênero:</span> {preset.genre}</div>
                      <div><span className="text-gray-500">Vibe:</span> {preset.vibe}</div>
                      <div><span className="text-gray-500">BPM:</span> {preset.bpm}</div>
                      <div><span className="text-gray-500">Duração:</span> {preset.duration}s</div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Todos os Presets */}
        <div className="space-y-2">
          <h4 className="text-sm font-semibold text-gray-400">Todos os Presets</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {presets
              .filter(p => !p.isFavorite)
              .map((preset) => (
                <Card key={preset.id} className="bg-gray-800 border-gray-700">
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base">{preset.name}</CardTitle>
                      <div className="flex gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 w-8 p-0"
                          onClick={() => onLoadPreset(preset)}
                          title="Carregar preset"
                        >
                          <Play className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 w-8 p-0 text-gray-400 hover:text-yellow-400"
                          onClick={() => toggleFavorite(preset.id)}
                        >
                          <Star className={`w-4 h-4 ${preset.isFavorite ? 'fill-yellow-400 text-yellow-400' : ''}`} />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 w-8 p-0 text-red-400 hover:text-red-300"
                          onClick={() => deletePreset(preset.id)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                    {preset.description && (
                      <p className="text-xs text-gray-400 truncate">{preset.description}</p>
                    )}
                  </CardHeader>
                  <CardContent>
                    <div className="text-xs text-gray-400 space-y-1">
                      <div><span className="text-gray-500">Gênero:</span> {preset.genre}</div>
                      <div><span className="text-gray-500">Vibe:</span> {preset.vibe}</div>
                      <div><span className="text-gray-500">BPM:</span> {preset.bpm}</div>
                      <div><span className="text-gray-500">Duração:</span> {preset.duration}s</div>
                    </div>
                  </CardContent>
                </Card>
              ))}
          </div>
        </div>
      </div>

      {presets.length === 0 && (
        <div className="text-center py-8 text-gray-500">
          Nenhum preset salvo ainda. Configure suas opções e salve um preset!
        </div>
      )}
    </div>
  );
}