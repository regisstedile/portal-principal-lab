'use client';
import { useState, useCallback, useEffect } from 'react';

export interface FavItem {
  source: 'splice' | 'local';
  id: string;
  name: string;
  bpm?: number | null;
  key?: string | null;
  keyScale?: string | null;
  chordType?: string | null;
  audioUrl?: string;
  instrument?: string | null;
  packName?: string;
  packImg?: string;
  addedAt: number;
}

export interface FavCollection {
  id: string;
  name: string;
  items: FavItem[];
  createdAt: number;
}

const LS_KEY    = 'splice_favorites_v1';
const DEFAULT_ID = 'default';

const mkDefault = (): FavCollection => ({
  id: DEFAULT_ID, name: 'Favoritos', items: [], createdAt: Date.now(),
});

function load(): FavCollection[] {
  if (typeof window === 'undefined') return [mkDefault()];
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? JSON.parse(raw) : [mkDefault()];
  } catch { return [mkDefault()]; }
}

function persist(cols: FavCollection[]) {
  localStorage.setItem(LS_KEY, JSON.stringify(cols));
}

export function useFavorites() {
  const [collections, setCollections] = useState<FavCollection[]>([]);

  useEffect(() => { setCollections(load()); }, []);

  const update = (cols: FavCollection[]) => { setCollections(cols); persist(cols); };

  const isFav = useCallback((source: 'splice' | 'local', id: string): boolean =>
    collections.some(c => c.items.some(i => i.source === source && i.id === id)),
  [collections]);

  const toggleFav = useCallback((item: Omit<FavItem, 'addedAt'>, collectionId = DEFAULT_ID) => {
    setCollections(prev => {
      const next = prev.map(c => {
        if (c.id !== collectionId) return c;
        const exists = c.items.some(i => i.source === item.source && i.id === item.id);
        return {
          ...c,
          items: exists
            ? c.items.filter(i => !(i.source === item.source && i.id === item.id))
            : [{ ...item, addedAt: Date.now() }, ...c.items],
        };
      });
      persist(next);
      return next;
    });
  }, []);

  const addCollection = useCallback((name: string): string => {
    const col: FavCollection = { id: `col-${Date.now()}`, name, items: [], createdAt: Date.now() };
    setCollections(prev => { const next = [...prev, col]; persist(next); return next; });
    return col.id;
  }, []);

  const removeCollection = useCallback((id: string) => {
    if (id === DEFAULT_ID) return;
    setCollections(prev => { const next = prev.filter(c => c.id !== id); persist(next); return next; });
  }, []);

  const exportJSON = useCallback(() => {
    const blob = new Blob([JSON.stringify(collections, null, 2)], { type: 'application/json' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href = url; a.download = 'favoritos-splice.json'; a.click();
    URL.revokeObjectURL(url);
  }, [collections]);

  const totalCount = collections.reduce((s, c) => s + c.items.length, 0);
  const defaultCol = collections.find(c => c.id === DEFAULT_ID) ?? mkDefault();

  return {
    collections, defaultCol, isFav, toggleFav,
    addCollection, removeCollection, exportJSON, totalCount,
  };
}
