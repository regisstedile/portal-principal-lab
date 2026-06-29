// src/hooks/use-presets.ts
import { useState, useEffect } from 'react';
import { MusicPreset } from '@/lib/types/music-generator';

const PRESETS_KEY = 'music-generator-presets';

export function usePresets() {
  const [presets, setPresets] = useState<MusicPreset[]>([]);

  // Load presets from localStorage on mount
  useEffect(() => {
    const savedPresets = localStorage.getItem(PRESETS_KEY);
    if (savedPresets) {
      try {
        setPresets(JSON.parse(savedPresets));
      } catch (error) {
        console.error('Error loading presets:', error);
        setPresets([]);
      }
    } else {
      // Initialize with default presets
      const defaultPresets: MusicPreset[] = [
        {
          id: 'preset-berlin-techno',
          name: 'Berlin Warehouse',
          description: 'Deep minimal techno for underground venues',
          genre: 'minimal-techno',
          vibe: 'dark-industrial',
          bpm: '120-128',
          duration: 180,
          createdAt: Date.now(),
          isFavorite: false
        },
        {
          id: 'preset-ibiza-summer',
          name: 'Ibiza Sunset',
          description: 'Melodic house for sunset sessions',
          genre: 'melodic-techno',
          vibe: 'euphoric-melodic',
          bpm: '120-128',
          duration: 180,
          createdAt: Date.now(),
          isFavorite: false
        },
        {
          id: 'preset-dnb-rave',
          name: 'Rave Energy',
          description: 'High-energy DnB for peak time',
          genre: 'drum-bass',
          vibe: 'aggressive-tense',
          bpm: '150+',
          duration: 180,
          createdAt: Date.now(),
          isFavorite: false
        }
      ];
      setPresets(defaultPresets);
      localStorage.setItem(PRESETS_KEY, JSON.stringify(defaultPresets));
    }
  }, []);

  // Save presets to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem(PRESETS_KEY, JSON.stringify(presets));
  }, [presets]);

  const createPreset = (selections: { genre: string; vibe: string; bpm: string; duration: number | string }, name: string, description?: string) => {
    const durationVal = typeof selections.duration === 'string' ? parseInt(selections.duration, 10) : selections.duration;
    const newPreset: MusicPreset = {
      id: `preset-${Date.now()}`,
      name,
      description,
      genre: selections.genre,
      vibe: selections.vibe,
      bpm: selections.bpm,
      duration: isNaN(durationVal) ? 180 : durationVal,
      createdAt: Date.now(),
      isFavorite: false
    };
    setPresets(prev => [newPreset, ...prev]);
  };

  const deletePreset = (id: string) => {
    setPresets(prev => prev.filter(preset => preset.id !== id));
  };

  const updatePreset = (id: string, updatedPreset: Partial<MusicPreset>) => {
    setPresets(prev =>
      prev.map(preset =>
        preset.id === id ? { ...preset, ...updatedPreset } : preset
      )
    );
  };

  const toggleFavorite = (id: string) => {
    setPresets(prev =>
      prev.map(preset =>
        preset.id === id ? { ...preset, isFavorite: !preset.isFavorite } : preset
      )
    );
  };

  const loadPreset = (id: string) => {
    const preset = presets.find(p => p.id === id);
    if (preset) {
      return {
        genre: preset.genre,
        vibe: preset.vibe,
        bpm: preset.bpm,
        duration: preset.duration
      };
    }
    return null;
  };

  const favorites = presets.filter(p => p.isFavorite);

  return {
    presets,
    favorites,
    createPreset,
    updatePreset,
    deletePreset,
    toggleFavorite,
    loadPreset
  };
}