'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Menu, X, Home, Video, Music2, Disc, Zap, Users,
  Mic, FileText, AlignLeft, Wand2, Layers, Radio,
  ChevronRight, Sparkles, FileJson, Film, Brain,
} from 'lucide-react';

const NAV = [
  {
    group: 'Criar',
    items: [
      { href: '/',                    icon: Home,      label: 'Home' },
      { href: '/generator',           icon: Video,     label: 'VEO-3 Generator' },
      { href: '/music-generator',     icon: Music2,    label: 'Music Generator' },
      { href: '/music-generator/composer', icon: Layers, label: 'Composer' },
      { href: '/kie-music',           icon: Sparkles,  label: 'Suno Music (KIE)' },
    ],
  },
  {
    group: 'Vídeo',
    items: [
      { href: '/second-brain',   icon: Brain,    label: 'Segundo Cérebro → Script' },
      { href: '/video-json',     icon: FileJson, label: 'Video JSON Composer' },
      { href: '/video-composer', icon: Film,     label: 'Video Composer' },
      { href: '/video-producer', icon: Layers,   label: 'Video Producer' },
    ],
  },
  {
    group: 'ElevenLabs',
    items: [
      { href: '/sound-effects',    icon: Zap,      label: 'Sound Effects' },
      { href: '/dialogue',         icon: Users,    label: 'Text to Dialogue' },
      { href: '/voice-isolator',   icon: Mic,      label: 'Voice Isolator' },
      { href: '/transcribe',       icon: FileText, label: 'Speech to Text' },
      { href: '/forced-alignment', icon: AlignLeft,label: 'Forced Alignment' },
    ],
  },
  {
    group: 'Inteligência',
    items: [
      { href: '/references',     icon: Disc,   label: 'Music Intelligence' },
      { href: '/audio-analyst',  icon: Wand2,  label: 'Audio Analyst' },
    ],
  },
  {
    group: 'Estúdio',
    items: [
      { href: '/instrument-studio', icon: Radio,  label: 'Instrument Studio' },
      { href: '/pipelines',         icon: Layers, label: 'Pipelines' },
      { href: '/als-reference',     icon: FileText, label: 'ALS Reference' },
      { href: '/golden-reference',  icon: Music2,   label: 'Golden Reference' },
    ],
  },
  {
    group: 'Samples',
    items: [
      { href: '/local-samples',   icon: Disc,    label: 'Local Samples (97k)' },
      { href: '/samples-catalog', icon: Sparkles, label: 'Sample Packs' },
      { href: '/ableton-catalog', icon: Music2,  label: 'Ableton Catalog' },
    ],
  },
];

export function GlobalNav() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  // Fecha ao mudar de rota
  useEffect(() => { setOpen(false); }, [pathname]);
  // Fecha ao clicar fora
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      const nav = document.getElementById('global-nav-sidebar');
      if (nav && !nav.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  return (
    <>
      {/* Toggle button */}
      <button
        onClick={() => setOpen(true)}
        className={`fixed top-4 left-4 z-50 p-2 rounded-xl bg-gray-900/80 border border-gray-700/60
          backdrop-blur-sm text-gray-400 hover:text-white hover:border-gray-600 transition-all
          ${open ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
        aria-label="Abrir menu"
      >
        <Menu className="w-5 h-5" />
      </button>

      {/* Overlay */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40"
            onClick={() => setOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <AnimatePresence>
        {open && (
          <motion.aside
            id="global-nav-sidebar"
            initial={{ x: -280 }}
            animate={{ x: 0 }}
            exit={{ x: -280 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="fixed top-0 left-0 h-full w-64 z-50 bg-gray-950/95 border-r border-gray-800/60 backdrop-blur-xl flex flex-col overflow-y-auto"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-800/60">
              <div className="flex items-center gap-2">
                <span className="text-lg">🎬</span>
                <span className="font-bold text-white text-sm">1-SPLICER</span>
              </div>
              <button onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg text-gray-500 hover:text-white hover:bg-gray-800 transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Nav groups */}
            <nav className="flex-1 px-3 py-4 space-y-6">
              {NAV.map((section) => (
                <div key={section.group}>
                  <p className="text-xs font-semibold text-gray-600 uppercase tracking-wider px-2 mb-2">
                    {section.group}
                  </p>
                  <ul className="space-y-0.5">
                    {section.items.map(({ href, icon: Icon, label }) => {
                      const active = pathname === href || (href !== '/' && pathname.startsWith(href));
                      return (
                        <li key={href}>
                          <Link
                            href={href}
                            className={`flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-all group
                              ${active
                                ? 'bg-lime-500/15 text-lime-400 border border-lime-500/20'
                                : 'text-gray-400 hover:text-white hover:bg-gray-800/60'}`}
                          >
                            <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-lime-400' : 'text-gray-500 group-hover:text-gray-300'}`} />
                            <span className="flex-1">{label}</span>
                            {active && <ChevronRight className="w-3 h-3 text-lime-400/60" />}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </nav>

            {/* Footer */}
            <div className="px-5 py-4 border-t border-gray-800/60">
              <p className="text-xs text-gray-600">
                por <span className="text-lime-400">@jeff.ecom</span>
              </p>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}
