'use client';

import { ReferenceFinder } from '@/components/references/reference-finder';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';

export default function ReferencesPage() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-gray-950 text-white">
      <div className="max-w-5xl mx-auto px-6 py-10">
        <button
          onClick={() => router.back()}
          className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors mb-8 text-sm"
        >
          <ArrowLeft className="w-4 h-4" /> Voltar
        </button>

        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">Music Intelligence</h1>
          <p className="text-gray-400">
            43.471 tracks · 1.209 gêneros · Camelot wheel · Reference Finder · Genre Stats
          </p>
        </div>

        <ReferenceFinder
          onUseAsReference={({ bpm, camelot, genre }) => {
            sessionStorage.setItem('refBpm', String(bpm));
            sessionStorage.setItem('refCamelot', camelot);
            sessionStorage.setItem('refGenre', genre);
          }}
        />
      </div>
    </div>
  );
}
