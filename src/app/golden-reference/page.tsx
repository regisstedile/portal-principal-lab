'use client';

import { useState, useEffect, useRef } from 'react';
import { Music2, Layers, Radio, Cpu, Zap, Clock, ChevronRight, ChevronDown, X } from 'lucide-react';

// ─── Types ────────────────────────────────────────────────────────────────────
interface Clip { id: number; start: number; end: number; name: string; color: number; noteCount?: number; pitches?: number[]; sampleFile?: string; warpMode?: number; loopOn?: boolean }
interface Device { type: string; name: string; plugin: string | null; on: boolean }
interface Automation { envelopes: number; events: number }
interface Mixer { volume: number; volumeDb: number; pan: number; on: boolean; sends: { value: number; on: boolean }[] }
interface Track { id: number | null; type: string; name: string; groupId: number; clipType: string | null; clips: Clip[]; devices: Device[]; automation: Automation; mixer: Mixer }
interface Locator { id: number; beat: number; name: string }
interface Stats { bpm: number; timeSignature: string; totalBeats: number; totalBars: number; trackCount: number; midiTrackCount: number; audioTrackCount: number; groupTrackCount: number; returnTrackCount: number; totalClips: number; totalDevices: number; totalAutomationEnvelopes: number; totalAutomationEvents: number }
interface GoldenData { project: string; liveVersion: string; stats: Stats; locators: Locator[]; tracks: Track[] }

// ─── Constants ────────────────────────────────────────────────────────────────
const TRACK_H = 28;
const GROUP_IDS: Record<number, string> = { 108: 'drums', 107: 'rim', 104: 'cymbals', 119: 'instruments', 112: 'atmo' };

function trackColor(t: Track): string {
  if (t.type === 'GroupTrack') return 'bg-gray-700/40 text-gray-400';
  if (t.type === 'ReturnTrack') return 'bg-teal-900/30 text-teal-300';
  if (t.type === 'AudioTrack') return 'bg-gray-700/40 text-gray-400';
  const gid = t.groupId;
  if (gid === 108 || gid === 107 || gid === 104) return 'bg-amber-900/20 text-amber-300';
  if (gid === 119 || gid === 112) return 'bg-blue-900/20 text-blue-300';
  if (t.name === 'Bassline') return 'bg-lime-900/20 text-lime-300';
  return 'bg-gray-800/30 text-gray-300';
}

function clipColor(t: Track): string {
  if (t.type === 'AudioTrack') return 'bg-gray-600/70 border-gray-500/50';
  const gid = t.groupId;
  if (gid === 108 || gid === 107 || gid === 104) return 'bg-amber-600/70 border-amber-500/40';
  if (gid === 119 || gid === 112) return 'bg-blue-600/70 border-blue-500/40';
  if (t.name === 'Bassline') return 'bg-lime-600/70 border-lime-500/40';
  return 'bg-violet-600/70 border-violet-500/40';
}

function indent(t: Track): number {
  if (t.type === 'GroupTrack' && t.groupId === -1) return 0;
  if (t.groupId === -1) return 0;
  const parentIsGroup = GROUP_IDS[t.groupId];
  if (!parentIsGroup) return 0;
  // Check if parent's parent is also a group
  const grandparent = Object.entries(GROUP_IDS).find(([id]) => {
    return false; // simplified — just 1 or 2 levels
  });
  return t.groupId === 108 ? 1 : t.groupId === 119 ? 1 : 2;
}

function noteToName(n: number): string {
  const names = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
  return `${names[n % 12]}${Math.floor(n / 12) - 1}`;
}

function deviceIcon(type: string) {
  if (type.includes('Plugin')) return '🔌';
  if (type.includes('Simpler') || type.includes('Sampler')) return '🎵';
  if (type.includes('Compressor') || type.includes('Limiter') || type.includes('Gate')) return '📊';
  if (type.includes('Eq') || type.includes('Filter')) return '🎚';
  if (type.includes('Reverb') || type.includes('Echo') || type.includes('Delay')) return '🌊';
  if (type.includes('Rack')) return '📦';
  if (type.includes('Arp') || type.includes('Chord')) return '🎹';
  return '⚙';
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function GoldenReferencePage() {
  const [data, setData] = useState<GoldenData | null>(null);
  const [selected, setSelected] = useState<Track | null>(null);
  const [collapsed, setCollapsed] = useState<Set<number>>(new Set());
  const timelineRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch('/api/golden-reference').then(r => r.json()).then(setData);
  }, []);

  if (!data) return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center text-gray-500 pt-16">
      Carregando...
    </div>
  );

  const { stats, locators, tracks } = data;
  const totalBars = stats.totalBars;

  // Build visible track list (hide children of collapsed groups)
  const visibleTracks = tracks.filter(t => {
    if (t.groupId === -1) return true;
    if (collapsed.has(t.groupId)) return false;
    // Check if grandparent collapsed
    const parent = tracks.find(p => p.id === t.groupId);
    if (parent && parent.groupId !== -1 && collapsed.has(parent.groupId)) return false;
    return true;
  });

  const toggleCollapse = (id: number | null) => {
    if (id === null) return;
    setCollapsed(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 pt-16">
      <div className="max-w-screen-2xl mx-auto px-4 py-6">

        {/* ── Header ── */}
        <div className="flex items-center gap-3 mb-6">
          <Music2 className="w-6 h-6 text-lime-400" />
          <div>
            <h1 className="text-xl font-bold text-white">{data.project}</h1>
            <p className="text-xs text-gray-500">Live {data.liveVersion} · Golden Reference</p>
          </div>
        </div>

        {/* ── Stats ── */}
        <div className="grid grid-cols-6 gap-2 mb-6">
          {[
            { label: 'BPM', value: stats.bpm, color: 'text-lime-400' },
            { label: 'Compasso', value: `${stats.timeSignature}`, color: 'text-blue-400' },
            { label: 'Bars', value: `${stats.totalBars}`, color: 'text-violet-400' },
            { label: 'Tracks', value: stats.trackCount, color: 'text-amber-400' },
            { label: 'Clips', value: stats.totalClips, color: 'text-rose-400' },
            { label: 'Automation', value: `${stats.totalAutomationEvents}`, color: 'text-teal-400' },
          ].map(s => (
            <div key={s.label} className="p-3 rounded-xl bg-gray-900/60 border border-gray-800/50">
              <div className={`text-xl font-bold ${s.color}`}>{s.value}</div>
              <div className="text-xs text-gray-600 mt-0.5">{s.label}</div>
            </div>
          ))}
        </div>

        {/* ── Arrangement View ── */}
        <div className="rounded-2xl border border-gray-800/60 bg-gray-900/30 overflow-hidden mb-4">

          {/* Column headers */}
          <div className="flex border-b border-gray-800/60">
            <div className="w-48 shrink-0 px-3 py-2 text-xs text-gray-600 font-semibold uppercase tracking-wider border-r border-gray-800/60">
              Track
            </div>
            <div className="flex-1 px-2 py-2 text-xs text-gray-600 font-semibold uppercase tracking-wider">
              Arrangement — {totalBars} bars @ {stats.bpm} BPM
            </div>
          </div>

          {/* Locator bar */}
          <div className="flex border-b border-gray-800/40">
            <div className="w-48 shrink-0 border-r border-gray-800/60 bg-gray-950/40" />
            <div className="flex-1 relative h-7 bg-gray-950/40" ref={timelineRef}>
              {locators.map(loc => {
                const pct = (loc.beat / stats.totalBeats) * 100;
                return (
                  <div key={loc.id} className="absolute top-0 h-full flex flex-col" style={{ left: `${pct}%` }}>
                    <div className="w-px h-full bg-lime-500/30" />
                    <div className="absolute top-1 left-1 text-lime-400 text-xs font-medium whitespace-nowrap">
                      {loc.name}
                    </div>
                  </div>
                );
              })}
              {/* Bar markers every 16 bars */}
              {Array.from({ length: Math.floor(totalBars / 16) }, (_, i) => {
                const bar = (i + 1) * 16;
                const pct = (bar * stats.timeSignature.startsWith('4') ? 4 : 4) / stats.totalBeats * bar * 100 / totalBars;
                const beatPos = bar * (parseInt(stats.timeSignature.split('/')[0]));
                const p = (beatPos / stats.totalBeats) * 100;
                return (
                  <div key={i} className="absolute top-0 h-full" style={{ left: `${p}%` }}>
                    <div className="w-px h-full bg-gray-700/30" />
                    <div className="absolute bottom-0.5 left-1 text-gray-700 text-xs">{bar}</div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Tracks */}
          <div className="divide-y divide-gray-800/30">
            {visibleTracks.map(track => {
              const isGroup = track.type === 'GroupTrack';
              const isCollapsed = track.id !== null && collapsed.has(track.id);
              const hasChildren = tracks.some(t => t.groupId === track.id);
              const depth = track.groupId === -1 ? 0 : tracks.find(p => p.id === track.groupId)?.groupId === -1 ? 1 : 2;
              const isSelected = selected?.id === track.id;

              return (
                <div key={track.id ?? track.name}
                  className={`flex ${isSelected ? 'bg-lime-900/10' : 'hover:bg-gray-800/20'} transition-colors`}
                  style={{ height: TRACK_H }}>

                  {/* Track name */}
                  <div
                    className={`w-48 shrink-0 flex items-center gap-1.5 px-2 border-r border-gray-800/40 cursor-pointer ${isGroup ? 'bg-gray-900/30' : ''}`}
                    style={{ paddingLeft: `${8 + depth * 12}px` }}
                    onClick={() => setSelected(isSelected ? null : track)}
                  >
                    {isGroup && hasChildren && (
                      <button onClick={e => { e.stopPropagation(); toggleCollapse(track.id); }}
                        className="text-gray-600 hover:text-gray-400 shrink-0">
                        {isCollapsed ? <ChevronRight className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                      </button>
                    )}
                    {!isGroup && <div className={`w-1.5 h-1.5 rounded-full shrink-0 ${clipColor(track).split(' ')[0].replace('bg-', 'bg-').replace('/70', '')}`} />}
                    <span className={`text-xs truncate ${isGroup ? 'text-gray-500 font-semibold uppercase tracking-wider' : 'text-gray-300'}`}>
                      {track.name}
                    </span>
                    {track.automation.envelopes > 0 && (
                      <Zap className="w-2.5 h-2.5 text-amber-500/60 shrink-0 ml-auto" />
                    )}
                  </div>

                  {/* Timeline */}
                  <div className="flex-1 relative overflow-hidden">
                    {/* Locator lines */}
                    {locators.map(loc => (
                      <div key={loc.id} className="absolute top-0 h-full w-px bg-lime-500/10"
                        style={{ left: `${(loc.beat / stats.totalBeats) * 100}%` }} />
                    ))}
                    {/* Clips */}
                    {track.clips.map(clip => {
                      const left = (clip.start / stats.totalBeats) * 100;
                      const width = ((clip.end - clip.start) / stats.totalBeats) * 100;
                      return (
                        <div key={clip.id}
                          className={`absolute top-1 bottom-1 rounded border ${clipColor(track)} overflow-hidden`}
                          style={{ left: `${left}%`, width: `${Math.max(width, 0.3)}%` }}
                          title={`${clip.name || 'clip'} | start: ${clip.start} beats | ${clip.noteCount !== undefined ? `${clip.noteCount} notas` : clip.sampleFile || ''}`}
                        >
                          {width > 3 && (
                            <span className="text-xs px-1 text-white/70 truncate block leading-tight mt-0.5 text-[9px]">
                              {clip.name || (clip.sampleFile ? clip.sampleFile.replace('.wav','').slice(-12) : '')}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ── Detail Panel ── */}
        {selected && (
          <div className="rounded-2xl border border-gray-800/60 bg-gray-900/40 p-5 mb-4">
            <div className="flex items-center gap-3 mb-4">
              <span className={`px-2 py-0.5 text-xs rounded-full border ${
                selected.type === 'MidiTrack' ? 'bg-blue-900/40 text-blue-300 border-blue-700/40' :
                selected.type === 'AudioTrack' ? 'bg-gray-800 text-gray-300 border-gray-700' :
                selected.type === 'GroupTrack' ? 'bg-amber-900/40 text-amber-300 border-amber-700/40' :
                'bg-teal-900/40 text-teal-300 border-teal-700/40'
              }`}>{selected.type}</span>
              <h2 className="font-bold text-white text-base">{selected.name}</h2>
              <button onClick={() => setSelected(null)} className="ml-auto text-gray-600 hover:text-gray-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-4">

              {/* Mixer */}
              <div>
                <p className="text-xs text-gray-500 font-semibold uppercase tracking-wider mb-2">Mixer</p>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Volume</span>
                    <span className="text-white font-mono">{selected.mixer?.volumeDb?.toFixed(1)} dB</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Pan</span>
                    <span className="text-white font-mono">{selected.mixer?.pan === 0 ? 'C' : (selected.mixer?.pan > 0 ? `R${(selected.mixer.pan * 100).toFixed(0)}` : `L${(-selected.mixer.pan * 100).toFixed(0)}`)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">On</span>
                    <span className={selected.mixer?.on ? 'text-lime-400' : 'text-red-400'}>{selected.mixer?.on ? 'Active' : 'Muted'}</span>
                  </div>
                  {selected.mixer?.sends?.map((s, i) => (
                    <div key={i} className="flex justify-between">
                      <span className="text-gray-500">Send {String.fromCharCode(65 + i)}</span>
                      <span className="text-white font-mono">{s.on ? `${(s.value * 100).toFixed(0)}%` : 'off'}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Devices */}
              <div>
                <p className="text-xs text-gray-500 font-semibold uppercase tracking-wider mb-2">
                  Dispositivos ({selected.devices.length})
                </p>
                <div className="space-y-1">
                  {selected.devices.map((d, i) => (
                    <div key={i} className={`text-xs flex items-center gap-2 ${d.on ? 'text-gray-300' : 'text-gray-600'}`}>
                      <span>{deviceIcon(d.type)}</span>
                      <span className="truncate">{d.plugin || d.name || d.type}</span>
                      {!d.on && <span className="text-red-500/60 ml-auto shrink-0">off</span>}
                    </div>
                  ))}
                </div>
              </div>

              {/* Clips + Automation */}
              <div>
                <p className="text-xs text-gray-500 font-semibold uppercase tracking-wider mb-2">
                  Clips ({selected.clips.length}) · Automação
                </p>
                <div className="space-y-1">
                  {selected.clips.map((c, i) => (
                    <div key={i} className="text-xs text-gray-400 flex items-center gap-2">
                      <span className="font-mono text-gray-600 w-12 shrink-0">
                        b{c.start}
                      </span>
                      <span className="truncate">{c.name || c.sampleFile || 'clip'}</span>
                      {c.noteCount !== undefined && (
                        <span className="text-gray-600 ml-auto shrink-0">{c.noteCount}n</span>
                      )}
                    </div>
                  ))}
                  {selected.automation.envelopes > 0 && (
                    <div className="mt-2 pt-2 border-t border-gray-800/50 text-xs text-amber-400/70">
                      {selected.automation.envelopes} envelope{selected.automation.envelopes > 1 ? 's' : ''} · {selected.automation.events} eventos
                    </div>
                  )}
                </div>

                {/* Pitches summary for MIDI tracks */}
                {selected.clips.some(c => c.pitches && c.pitches.length > 0) && (
                  <div className="mt-2 pt-2 border-t border-gray-800/50">
                    <p className="text-xs text-gray-600 mb-1">Notas usadas:</p>
                    <div className="flex flex-wrap gap-1">
                      {Array.from(new Set(selected.clips.flatMap(c => c.pitches || []))).sort((a,b) => a-b).map(n => (
                        <span key={n} className="text-xs px-1.5 py-0.5 rounded bg-blue-900/40 text-blue-300 font-mono">
                          {noteToName(n)}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ── Track summary grid ── */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-gray-800/50 bg-gray-900/30 p-4">
            <p className="text-xs text-gray-500 font-semibold uppercase tracking-wider mb-3">Dispositivos por Track</p>
            <div className="space-y-1">
              {tracks.filter(t => t.devices.length > 0 && t.type !== 'GroupTrack').map(t => (
                <div key={t.id} className="flex items-center gap-2 text-xs">
                  <span className="text-gray-400 w-28 truncate">{t.name}</span>
                  <div className="flex-1 flex gap-0.5">
                    {t.devices.map((d, i) => (
                      <span key={i} title={d.plugin || d.name || d.type}
                        className="px-1 rounded bg-gray-800 text-gray-500 text-xs">
                        {deviceIcon(d.type)}
                      </span>
                    ))}
                  </div>
                  <span className="text-gray-700 shrink-0">{t.devices.length}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-gray-800/50 bg-gray-900/30 p-4">
            <p className="text-xs text-gray-500 font-semibold uppercase tracking-wider mb-3">Automação por Track</p>
            <div className="space-y-1">
              {tracks.filter(t => t.automation.envelopes > 0).sort((a,b) => b.automation.events - a.automation.events).map(t => (
                <div key={t.id} className="flex items-center gap-2 text-xs">
                  <span className="text-gray-400 w-28 truncate">{t.name}</span>
                  <div className="flex-1 bg-gray-800/50 rounded-full h-1.5 overflow-hidden">
                    <div className="h-full bg-amber-500/60 rounded-full"
                      style={{ width: `${Math.min((t.automation.events / stats.totalAutomationEvents) * 100, 100)}%` }} />
                  </div>
                  <span className="text-amber-500/70 w-8 text-right shrink-0">{t.automation.events}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
