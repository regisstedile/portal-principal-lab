// src/components/music-generator/library-panel.tsx
'use client';

import { useState } from 'react';
import { useMusicLibrary } from '@/hooks/use-music-library';
import { LibraryTrack } from '@/lib/types/presets';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Trash2, Download, Play, RotateCcw, Clock, Volume2 } from 'lucide-react';
import { formatDuration } from '@/lib/utils';

interface LibraryPanelProps {
  onPlayTrack: (track: LibraryTrack) => void;
}

export function LibraryPanel({ onPlayTrack }: LibraryPanelProps) {
  const { tracks, removeTrack } = useMusicLibrary();
  const [currentlyPlaying, setCurrentlyPlaying] = useState<string | null>(null);

  const handlePlay = (track: LibraryTrack) => {
    setCurrentlyPlaying(track.id);
    onPlayTrack(track);
  };

  const handleDownload = (track: LibraryTrack) => {
    const link = document.createElement('a');
    link.href = track.audioUrl;
    link.download = `${track.name}.mp3`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Biblioteca</h3>
        <div className="text-sm text-gray-400">
          {tracks.length} faixa{tracks.length !== 1 ? 's' : ''}
        </div>
      </div>

      <div className="space-y-3 max-h-96 overflow-y-auto">
        {tracks.map((track) => (
          <Card key={track.id} className="bg-gray-800 border-gray-700">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base truncate">{track.name}</CardTitle>
                <div className="flex gap-1">
                  <Button
                    size="sm"
                    variant="ghost"
                    className={`h-8 w-8 p-0 ${currentlyPlaying === track.id ? 'text-lime-400' : ''}`}
                    onClick={() => handlePlay(track)}
                  >
                    {currentlyPlaying === track.id ? 
                      <RotateCcw className="w-4 h-4 animate-spin" /> : 
                      <Play className="w-4 h-4" />
                    }
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 w-8 p-0"
                    onClick={() => handleDownload(track)}
                  >
                    <Download className="w-4 h-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 w-8 p-0 text-red-400 hover:text-red-300"
                    onClick={() => removeTrack(track.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-4 text-xs text-gray-400 mb-2">
                <div className="flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {formatDuration(track.duration)}
                </div>
                <div className="flex items-center gap-1">
                  <Volume2 className="w-3 h-3" />
                  {track.metadata.genre}
                </div>
              </div>
              <div className="flex flex-wrap gap-1">
                <Badge variant="secondary" className="text-xs">
                  {track.metadata.vibe}
                </Badge>
                <Badge variant="secondary" className="text-xs">
                  {track.metadata.bpm}
                </Badge>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {tracks.length === 0 && (
        <div className="text-center py-8 text-gray-500">
          Sua biblioteca está vazia. Gere uma música para adicioná-la aqui!
        </div>
      )}
    </div>
  );
}