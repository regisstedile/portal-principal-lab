import { Suspense } from 'react';
import { MusicWizard } from '@/components/music-generator/music-wizard';

// Disable static generation for this page because it uses useSearchParams
export const dynamic = 'force-dynamic';

export default function MusicGeneratorPage() {
    return (
        <Suspense fallback={<div className="min-h-screen bg-black text-white flex items-center justify-center">Carregando...</div>}>
            <MusicWizard />
        </Suspense>
    );
}
