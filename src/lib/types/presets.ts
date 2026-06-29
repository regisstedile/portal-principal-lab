// src/lib/types/presets.ts

export interface Preset {
  id: string;
  name: string;
  description: string;
  genre: string;
  vibe: string;
  bpm: string;
  duration: number;
  timestamp: number;
  tags: string[];
}

export interface LibraryTrack {
  id: string;
  name: string;
  audioUrl: string;
  duration: number;
  metadata: {
    genre: string;
    vibe: string;
    bpm: string;
  };
  compositionPlan?: string;
  timestamp: number;
}