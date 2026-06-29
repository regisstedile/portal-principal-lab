'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  ArrowLeft, Search, Package, Folder, FileMusic,
  Layers, Music2, ExternalLink, RefreshCw, Grid3X3, List,
} from 'lucide-react';
import Link from 'next/link';

// ── Types ─────────────────────────────────────────────────────────────────────
interface CatalogItem {
  categoria: string;
  nome: string;
  tipo: string;
  tamanho_mb: number;
  top_url: string;
  top_title: string;
  top_description: string;
  search_name: string;
  image_url: string;
}

interface Stats {
  total: number;
  por_categoria: Record<string, number>;
  por_tipo: Record<string, number>;
  inventario_file: string;
  enriched_file: string | null;
}

// ── Helpers ───────────────────────────────────────────────────────────────────
const CAT_LABELS: Record<string, string> = {
  '01-PACKS-OFICIAL-ABLETON': 'Oficial Ableton',
  '02-PACKS-TERCEIROS': 'Terceiros',
  '03-MAX-FOR-LIVE': 'Max for Live',
  '04-TEMPLATES-PROJETOS': 'Templates',
  '05-DRUM-KITS': 'Drum Kits',
};

const CAT_COLORS: Record<string, string> = {
  '01-PACKS-OFICIAL-ABLETON': 'bg-lime-900/40 text-lime-300 border-lime-800/50',
  '02-PACKS-TERCEIROS':       'bg-blue-900/40 text-blue-300 border-blue-800/50',
  '03-MAX-FOR-LIVE':          'bg-violet-900/40 text-violet-300 border-violet-800/50',
  '04-TEMPLATES-PROJETOS':    'bg-amber-900/40 text-amber-300 border-amber-800/50',
  '05-DRUM-KITS':             'bg-rose-900/40 text-rose-300 border-rose-800/50',
};

const TYPE_ICONS: Record<string, React.ElementType> = {
  alp:    Package,
  pasta:  Folder,
  als:    FileMusic,
  amxd:   Layers,
  zip:    FileMusic,
};

const TYPE_COLORS: Record<string, string> = {
  alp:   'text-lime-400',
  pasta: 'text-blue-400',
  als:   'text-violet-400',
  amxd:  'text-orange-400',
  zip:   'text-gray-400',
};

const CAT_GRADIENT: Record<string, string> = {
  '01-PACKS-OFICIAL-ABLETON': 'from-lime-900 to-emerald-950',
  '02-PACKS-TERCEIROS':       'from-blue-900 to-indigo-950',
  '03-MAX-FOR-LIVE':          'from-violet-900 to-purple-950',
  '04-TEMPLATES-PROJETOS':    'from-amber-900 to-orange-950',
  '05-DRUM-KITS':             'from-rose-900 to-gray-950',
};

function nameInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(w => w.length > 2)
    .slice(0, 2)
    .map(w => w[0].toUpperCase())
    .join('');
}

function cleanName(raw: string): string {
  // strip extension
  let name = raw.replace(/\.[a-z0-9]+$/i, '');
  // strip _rNNNNN_vN.N patterns
  name = name.replace(/_r\d{4,}/gi, '');
  name = name.replace(/[_-]v?\d+[\.\d]*[_-]?/gi, ' ');
  // camelCase split
  name = name.replace(/(?<=[a-z])(?=[A-Z])/g, ' ');
  // dots/underscores to space
  name = name.replace(/[._]+/g, ' ').replace(/-/g, ' ');
  // collapse spaces
  name = name.replace(/\s{2,}/g, ' ').trim();
  // Remove trailing noise
  for (const suffix of ['For Ableton Live', 'Ableton Live', 'For Max For Live',
    'Max For Live', 'AMXD', 'ALP', 'Max4Live', 'LE']) {
    name = name.replace(new RegExp(`\\s*${suffix}\\s*$`, 'i'), '');
  }
  return name.trim();
}

function formatSize(mb: number): string {
  if (!mb) return '';
  if (mb >= 1000) return `${(mb / 1024).toFixed(1)} GB`;
  return `${mb.toFixed(0)} MB`;
}

// ── Category tabs ─────────────────────────────────────────────────────────────
const ALL_CATS = ['all', '01-PACKS-OFICIAL-ABLETON', '02-PACKS-TERCEIROS',
  '03-MAX-FOR-LIVE', '04-TEMPLATES-PROJETOS', '05-DRUM-KITS'];

// ── Card ──────────────────────────────────────────────────────────────────────
function ItemCard({ item }: { item: CatalogItem }) {
  const Icon     = TYPE_ICONS[item.tipo] ?? Music2;
  const typeColor = TYPE_COLORS[item.tipo] ?? 'text-gray-400';
  const display  = item.search_name || cleanName(item.nome);
  const gradient = CAT_GRADIENT[item.categoria] ?? 'from-gray-800 to-gray-950';
  const initials = nameInitials(display);

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden hover:border-gray-600 transition-all flex flex-col group">
      {/* Cover art */}
      <div className="relative shrink-0">
        {item.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.image_url}
            alt={display}
            className="w-full aspect-square object-cover"
            onError={e => {
              const img = e.currentTarget;
              img.style.display = 'none';
              (img.nextElementSibling as HTMLElement | null)?.classList.remove('hidden');
            }}
          />
        ) : null}
        <div className={`${item.image_url ? 'hidden' : ''} w-full aspect-square bg-gradient-to-br ${gradient} flex items-center justify-center`}>
          <Icon className={`w-8 h-8 ${typeColor} opacity-30`} />
          <span className="absolute text-2xl font-black text-white/10 tracking-tighter select-none">{initials}</span>
        </div>

        {/* Overlay badges */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/10 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
        <span className={`absolute top-2 left-2 text-[9px] px-1.5 py-0.5 rounded border backdrop-blur-sm font-medium uppercase ${CAT_COLORS[item.categoria] ?? 'bg-gray-800 text-gray-400 border-gray-700'}`}>
          {CAT_LABELS[item.categoria] ?? item.categoria}
        </span>
        {item.top_url && (
          <a href={item.top_url} target="_blank" rel="noreferrer"
            className="absolute top-2 right-2 bg-black/60 backdrop-blur-sm text-sky-400 hover:text-sky-200 p-1 rounded-md transition-colors"
            onClick={e => e.stopPropagation()}>
            <ExternalLink className="w-3 h-3" />
          </a>
        )}
        <span className={`absolute bottom-2 left-2 text-[9px] uppercase font-mono opacity-0 group-hover:opacity-100 transition-opacity bg-black/60 backdrop-blur-sm px-1.5 py-0.5 rounded ${typeColor}`}>
          {item.tipo}
        </span>
      </div>

      {/* Info */}
      <div className="p-3 flex flex-col gap-1.5 flex-1">
        <p className="text-sm font-semibold text-gray-100 leading-snug group-hover:text-white line-clamp-2">
          {display}
        </p>
        {item.top_description && (
          <p className="text-[11px] text-gray-500 leading-relaxed line-clamp-2">
            {item.top_description}
          </p>
        )}
        <div className="flex items-center gap-2 mt-auto pt-1.5 border-t border-gray-800/50">
          {item.tamanho_mb > 0 && (
            <span className="text-[10px] text-gray-700">{formatSize(item.tamanho_mb)}</span>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Row (list view) ───────────────────────────────────────────────────────────
function ItemRow({ item }: { item: CatalogItem }) {
  const Icon      = TYPE_ICONS[item.tipo] ?? Music2;
  const typeColor = TYPE_COLORS[item.tipo] ?? 'text-gray-400';
  const display   = item.search_name || cleanName(item.nome);
  const gradient  = CAT_GRADIENT[item.categoria] ?? 'from-gray-800 to-gray-950';

  return (
    <div className="flex items-center gap-3 px-4 py-2.5 border-b border-gray-800/50 hover:bg-gray-900/60 transition-colors group">
      {/* Thumbnail */}
      <div className="w-8 h-8 rounded shrink-0 overflow-hidden">
        {item.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.image_url} alt="" className="w-full h-full object-cover"
            onError={e => {
              const img = e.currentTarget;
              img.style.display = 'none';
              (img.nextElementSibling as HTMLElement | null)?.classList.remove('hidden');
            }}
          />
        ) : null}
        <div className={`${item.image_url ? 'hidden' : ''} w-full h-full bg-gradient-to-br ${gradient} flex items-center justify-center`}>
          <Icon className={`w-3 h-3 ${typeColor} opacity-50`} />
        </div>
      </div>
      <span className="flex-1 text-sm text-gray-300 truncate group-hover:text-white">{display}</span>
      <span className={`text-[10px] px-1.5 py-0.5 rounded border shrink-0 ${CAT_COLORS[item.categoria] ?? 'bg-gray-800 text-gray-400 border-gray-700'}`}>
        {CAT_LABELS[item.categoria] ?? item.categoria}
      </span>
      <span className="text-[10px] text-gray-600 w-10 text-right shrink-0">{item.tipo}</span>
      <span className="text-[10px] text-gray-600 w-16 text-right shrink-0">{formatSize(item.tamanho_mb)}</span>
      {item.top_url
        ? <a href={item.top_url} target="_blank" rel="noreferrer" className="text-sky-600 hover:text-sky-400 shrink-0"><ExternalLink className="w-3 h-3" /></a>
        : <span className="w-3 shrink-0" />
      }
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────
export default function AbletonCatalogPage() {
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [query, setQuery] = useState('');
  const [activeCat, setActiveCat] = useState('all');
  const [activeTipo, setActiveTipo] = useState('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  useEffect(() => {
    fetch('/api/ableton-catalog')
      .then(async r => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error ?? 'Erro ao carregar catálogo');
        setItems(d.items);
        setStats(d.stats);
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const tipos = useMemo(() => ['all', ...Object.keys(stats?.por_tipo ?? {}).sort()], [stats]);

  const filtered = useMemo(() => items.filter(item => {
    if (activeCat !== 'all' && item.categoria !== activeCat) return false;
    if (activeTipo !== 'all' && item.tipo !== activeTipo) return false;
    if (query) {
      const q = query.toLowerCase();
      const display = (item.search_name || cleanName(item.nome)).toLowerCase();
      return display.includes(q) || item.nome.toLowerCase().includes(q) || item.top_description.toLowerCase().includes(q);
    }
    return true;
  }), [items, activeCat, activeTipo, query]);

  return (
    <div className="min-h-screen bg-black text-white flex flex-col">
      {/* Top bar */}
      <div className="border-b border-gray-800/60 px-6 py-4 flex items-center gap-3 shrink-0">
        <Link href="/" className="text-gray-500 hover:text-gray-300 transition-colors">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <Package className="w-5 h-5 text-lime-400" />
        <h1 className="text-sm font-semibold text-gray-200">Ableton Library Catalog</h1>
        {stats && (
          <span className="text-xs text-gray-600">
            {stats.total} itens · {stats.inventario_file}
            {stats.enriched_file && <span className="text-sky-700"> · +enriched</span>}
          </span>
        )}
        <button
          onClick={() => setViewMode(v => v === 'grid' ? 'list' : 'grid')}
          className="ml-auto text-gray-600 hover:text-gray-300 transition-colors"
          title={viewMode === 'grid' ? 'Lista' : 'Grade'}
        >
          {viewMode === 'grid' ? <List className="w-4 h-4" /> : <Grid3X3 className="w-4 h-4" />}
        </button>
      </div>

      {/* Stats bar */}
      {stats && (
        <div className="border-b border-gray-800/40 px-6 py-2 flex items-center gap-4 overflow-x-auto shrink-0">
          {ALL_CATS.filter(c => c !== 'all').map(cat => (
            <div key={cat} className="flex items-center gap-1.5 shrink-0">
              <span className={`w-2 h-2 rounded-full ${cat === '01-PACKS-OFICIAL-ABLETON' ? 'bg-lime-400' : cat === '02-PACKS-TERCEIROS' ? 'bg-blue-400' : cat === '03-MAX-FOR-LIVE' ? 'bg-violet-400' : cat === '04-TEMPLATES-PROJETOS' ? 'bg-amber-400' : 'bg-rose-400'}`} />
              <span className="text-[10px] text-gray-500">{CAT_LABELS[cat]}</span>
              <span className="text-[10px] text-gray-700">{stats.por_categoria[cat] ?? 0}</span>
            </div>
          ))}
        </div>
      )}

      {/* Filters */}
      <div className="border-b border-gray-800/40 px-6 py-3 flex items-center gap-4 shrink-0 flex-wrap">
        {/* Search */}
        <div className="flex items-center gap-2 bg-gray-900 border border-gray-700/40 rounded-lg px-3 py-1.5 w-64">
          <Search className="w-3.5 h-3.5 text-gray-500 shrink-0" />
          <input
            className="flex-1 bg-transparent text-xs text-gray-300 outline-none placeholder:text-gray-600"
            placeholder="Buscar pack, device, template..."
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
        </div>

        {/* Category tabs */}
        <div className="flex items-center gap-1">
          {ALL_CATS.map(cat => (
            <button
              key={cat}
              onClick={() => setActiveCat(cat)}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                activeCat === cat
                  ? 'bg-lime-400 text-black'
                  : 'text-gray-500 hover:text-gray-300 hover:bg-gray-800'
              }`}
            >
              {cat === 'all' ? 'Todos' : CAT_LABELS[cat]}
            </button>
          ))}
        </div>

        {/* Type filter */}
        <div className="flex items-center gap-1 ml-auto">
          {tipos.map(tipo => (
            <button
              key={tipo}
              onClick={() => setActiveTipo(tipo)}
              className={`px-2 py-1 rounded-lg text-[10px] uppercase font-medium transition-colors ${
                activeTipo === tipo
                  ? 'bg-gray-700 text-white'
                  : 'text-gray-600 hover:text-gray-400 hover:bg-gray-900'
              }`}
            >
              {tipo === 'all' ? 'tipo' : tipo}
              {tipo !== 'all' && stats && (
                <span className="ml-1 text-gray-600">{stats.por_tipo[tipo]}</span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {loading && (
          <div className="flex items-center justify-center h-64 gap-3 text-gray-600">
            <RefreshCw className="w-5 h-5 animate-spin" />
            <span className="text-sm">Carregando catálogo...</span>
          </div>
        )}

        {error && (
          <div className="flex items-center justify-center h-64">
            <p className="text-sm text-red-400">{error}</p>
          </div>
        )}

        {!loading && !error && filtered.length === 0 && (
          <div className="flex items-center justify-center h-64 text-gray-700 text-sm">
            Nenhum item encontrado
          </div>
        )}

        {!loading && !error && filtered.length > 0 && (
          <>
            {viewMode === 'grid' ? (
              <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                {filtered.map((item, i) => (
                  <ItemCard key={`${item.categoria}-${item.nome}-${i}`} item={item} />
                ))}
              </div>
            ) : (
              <div>
                <div className="flex items-center gap-3 px-4 py-2 bg-gray-950/80 border-b border-gray-800/50 sticky top-0">
                  <span className="w-3.5 shrink-0" />
                  <span className="flex-1 text-[10px] text-gray-600 uppercase">Nome</span>
                  <span className="text-[10px] text-gray-600 uppercase w-28 text-right shrink-0">Categoria</span>
                  <span className="text-[10px] text-gray-600 uppercase w-10 text-right shrink-0">Tipo</span>
                  <span className="text-[10px] text-gray-600 uppercase w-16 text-right shrink-0">Tamanho</span>
                  <span className="w-3 shrink-0" />
                </div>
                {filtered.map((item, i) => (
                  <ItemRow key={`${item.categoria}-${item.nome}-${i}`} item={item} />
                ))}
              </div>
            )}

            <div className="px-6 py-3 border-t border-gray-800/40 text-center">
              <span className="text-xs text-gray-700">
                {filtered.length} de {items.length} itens
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
