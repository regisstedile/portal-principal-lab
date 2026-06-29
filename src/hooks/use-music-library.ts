// src/hooks/use-music-library.ts
import { useState, useEffect } from 'react';
import { LibraryTrack } from '@/lib/types/presets';

const LIBRARY_KEY = 'music-generator-library';

export function useMusicLibrary() {
  const [tracks, setTracks] = useState<LibraryTrack[]>([]);

  // Load tracks from localStorage on mount
  useEffect(() => {
    const savedTracks = localStorage.getItem(LIBRARY_KEY);
    if (savedTracks) {
      try {
        setTracks(JSON.parse(savedTracks));
      } catch (error) {
        console.error('Error loading library tracks:', error);
        setTracks([]);
      }
    }
  }, []);

  // Save tracks to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem(LIBRARY_KEY, JSON.stringify(tracks));
  }, [tracks]);

  const addTrack = (
    name: string, 
    audioUrl: string, 
    duration: number, 
    metadata: LibraryTrack['metadata'], 
    extraData?: { plan?: string }
  ) => {
    const newTrack: LibraryTrack = {
      id: `track-${Date.now()}`,
      name,
      audioUrl,
      duration,
      metadata,
      timestamp: Date.now(),
      compositionPlan: extraData?.plan
    };
    setTracks(prev => [newTrack, ...prev]);
  };

  const removeTrack = (id: string) => {
    setTracks(prev => prev.filter(track => track.id !== id));
  };

  const updateTrack = (id: string, updatedTrack: Partial<LibraryTrack>) => {
    setTracks(prev => 
      prev.map(track => 
        track.id === id ? { ...track, ...updatedTrack } : track
      )
    );
  };

  const getTrack = (id: string) => {
    return tracks.find(track => track.id === id);
  };

  return {
    tracks,
    addTrack,
    removeTrack,
    updateTrack,
    getTrack
  };
}