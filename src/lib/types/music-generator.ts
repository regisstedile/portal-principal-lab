/**
 * Music Generator - Type Definitions
 * Central type definitions for presets, library, and generator state
 */

// ============================================================
// PRESET SYSTEM
// ============================================================

export interface MusicPreset {
  id: string;
  name: string;
  description?: string;
  genre: string;
  vibe: string;
  bpm: string;
  duration: number;
  createdAt: number;
  isFavorite?: boolean;
}

export interface PresetFormData {
  name: string;
  description?: string;
}

// ============================================================
// MUSIC LIBRARY
// ============================================================

export interface LibraryTrack {
  id: string;
  name: string;
  audioUrl: string;
  duration: number;
  createdAt: number;
  preset?: {
    genre: string;
    vibe: string;
    bpm: string;
  };
  metadata?: {
    plan?: string;
    prompt?: string;
  };
  isFavorite?: boolean;
}

export interface LibraryFilters {
  search: string;
  sortBy: 'newest' | 'oldest' | 'name';
  favoritesOnly: boolean;
}

// ============================================================
// GENERATOR STATE
// ============================================================

export interface GeneratorSelections {
  genre: string;
  vibe: string;
  bpm: string;
  duration: number | string; // Updated to allow string from UI
  instrumental?: boolean;
  lyrics?: string;
}

export interface GeneratorState {
  currentStep: number;
  selections: GeneratorSelections;
  planText: string;
  isGeneratingPlan: boolean;
  isGeneratingMusic: boolean;
  audioUrl: string | null;
  error: string | null;
}

// ============================================================
// SHARE FUNCTIONALITY
// ============================================================

export interface ShareableTrack {
  name: string;
  genre: string;
  vibe: string;
  bpm: string;
  duration: number;
  createdAt: number;
}

export type ShareFormat = 'json' | 'text' | 'link';
