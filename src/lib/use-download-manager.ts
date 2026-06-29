'use client';
import { useState, useEffect, useCallback, useRef } from 'react';

export type DlStatus = 'queued' | 'active' | 'done' | 'failed';

export interface DlItem {
  id: string;
  filename: string;
  src: string;
  status: DlStatus;
  progress: number;
  error?: string;
  addedAt: number;
  bytes?: number;
}

const MAX_CONCURRENT = 2;
const LS_KEY = 'splice_dl_history_v1';

function loadHistory(): DlItem[] {
  if (typeof window === 'undefined') return [];
  try { return JSON.parse(localStorage.getItem(LS_KEY) ?? '[]'); }
  catch { return []; }
}

export function useDownloadManager() {
  const [queue,   setQueue]   = useState<DlItem[]>([]);
  const [history, setHistory] = useState<DlItem[]>(loadHistory);
  const xhrMap = useRef<Map<string, XMLHttpRequest>>(new Map());

  const start = useCallback((item: DlItem) => {
    setQueue(prev => prev.map(d => d.id === item.id ? { ...d, status: 'active' } : d));

    const xhr = new XMLHttpRequest();
    xhrMap.current.set(item.id, xhr);
    xhr.open('GET', item.src);
    xhr.responseType = 'blob';

    xhr.onprogress = e => {
      if (!e.lengthComputable) return;
      const pct = Math.round(e.loaded / e.total * 100);
      setQueue(prev => prev.map(d => d.id === item.id ? { ...d, progress: pct, bytes: e.total } : d));
    };

    xhr.onload = () => {
      xhrMap.current.delete(item.id);
      if (xhr.status >= 200 && xhr.status < 300) {
        const blob = xhr.response as Blob;
        const url  = URL.createObjectURL(blob);
        const a    = document.createElement('a');
        a.href = url; a.download = item.filename; a.click();
        URL.revokeObjectURL(url);
        const done: DlItem = { ...item, status: 'done', progress: 100, bytes: blob.size };
        setQueue(prev => prev.filter(d => d.id !== item.id));
        setHistory(prev => {
          const next = [done, ...prev].slice(0, 50);
          localStorage.setItem(LS_KEY, JSON.stringify(next));
          return next;
        });
      } else {
        setQueue(prev => prev.map(d => d.id === item.id
          ? { ...d, status: 'failed', error: `HTTP ${xhr.status}` } : d));
      }
    };
    xhr.onerror = () => {
      xhrMap.current.delete(item.id);
      setQueue(prev => prev.map(d => d.id === item.id
        ? { ...d, status: 'failed', error: 'Erro de rede' } : d));
    };
    xhr.send();
  }, []);

  // Auto-start queued items when slots free up
  useEffect(() => {
    const slots = MAX_CONCURRENT - xhrMap.current.size;
    if (slots <= 0) return;
    const next = queue.find(d => d.status === 'queued' && !xhrMap.current.has(d.id));
    if (next) start(next);
  }, [queue, start]);

  const add = useCallback((filename: string, src: string): string => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setQueue(prev => [...prev, { id, filename, src, status: 'queued', progress: 0, addedAt: Date.now() }]);
    return id;
  }, []);

  const cancel = useCallback((id: string) => {
    xhrMap.current.get(id)?.abort();
    xhrMap.current.delete(id);
    setQueue(prev => prev.filter(d => d.id !== id));
  }, []);

  const retry = useCallback((id: string) => {
    setQueue(prev => prev.map(d =>
      d.id === id ? { ...d, status: 'queued', progress: 0, error: undefined } : d));
  }, []);

  const clearDone = useCallback(() => {
    setQueue(prev => prev.filter(d => d.status !== 'done' && d.status !== 'failed'));
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]); localStorage.removeItem(LS_KEY);
  }, []);

  const activeCount = queue.filter(d => d.status === 'queued' || d.status === 'active').length;

  return { queue, history, add, cancel, retry, clearDone, clearHistory, activeCount };
}
