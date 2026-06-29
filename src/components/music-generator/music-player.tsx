'use client';

import { useState, useRef, useEffect } from 'react';
import { Play, Pause, Download, Music, Share2, Heart, MessageCircle } from 'lucide-react';
import { ExportModal } from './export-modal';
import { ShareModal } from './share-modal';
import { WaveformVisualizer } from './waveform-visualizer';
import { useMusicLibrary } from '@/hooks/use-music-library';

interface MusicPlayerProps {
    audioUrl: string;
    onReset: () => void;
}

export function MusicPlayer({ audioUrl, onReset }: MusicPlayerProps) {
    const audioRef = useRef<HTMLAudioElement>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [isExportModalOpen, setIsExportModalOpen] = useState(false);
    const [isShareModalOpen, setIsShareModalOpen] = useState(false);
    const { getTrack } = useMusicLibrary();

    // Get track info if available in library
    const trackId = audioUrl.split('/').pop()?.split('.')[0] || '';
    const track = getTrack(trackId);

    useEffect(() => {
        const audio = audioRef.current;
        if (!audio) return;

        const updateTime = () => setCurrentTime(audio.currentTime);
        const updateDuration = () => setDuration(audio.duration);
        const onEnded = () => setIsPlaying(false);

        audio.addEventListener('timeupdate', updateTime);
        audio.addEventListener('loadedmetadata', updateDuration);
        audio.addEventListener('ended', onEnded);

        return () => {
            audio.removeEventListener('timeupdate', updateTime);
            audio.removeEventListener('loadedmetadata', updateDuration);
            audio.removeEventListener('ended', onEnded);
        };
    }, []);

    // Cleanup audio URL on unmount or change
    useEffect(() => {
        return () => {
            if (audioUrl) {
                URL.revokeObjectURL(audioUrl);
            }
        };
    }, [audioUrl]);

    const togglePlay = () => {
        if (audioRef.current) {
            if (isPlaying) {
                audioRef.current.pause();
            } else {
                audioRef.current.play();
            }
            setIsPlaying(!isPlaying);
        }
    };

    const formatTime = (time: number) => {
        const minutes = Math.floor(time / 60);
        const seconds = Math.floor(time % 60);
        return `${minutes}:${seconds.toString().padStart(2, '0')}`;
    };

    const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
        const time = parseFloat(e.target.value);
        if (audioRef.current) {
            audioRef.current.currentTime = time;
            setCurrentTime(time);
        }
    };

    return (
        <>
            <div className="w-full max-w-2xl mx-auto bg-gray-900 rounded-xl p-8 border border-gray-800 shadow-2xl">
                <audio ref={audioRef} src={audioUrl} />

                {/* Waveform Visualizer */}
                <div className="h-32 bg-gray-800 rounded-lg mb-8 overflow-hidden">
                    <WaveformVisualizer
                        audioUrl={audioUrl}
                        isPlaying={isPlaying}
                        className="h-full"
                    />
                </div>

                {/* Controls */}
                <div className="flex flex-col gap-4">
                    <div className="flex items-center justify-between text-xs text-gray-400 font-mono">
                        <span>{formatTime(currentTime)}</span>
                        <span>{formatTime(duration)}</span>
                    </div>

                    <input
                        type="range"
                        min="0"
                        max={duration || 100}
                        value={currentTime}
                        onChange={handleSeek}
                        aria-label="Audio timeline"
                        aria-valuemin={0}
                        aria-valuemax={duration}
                        aria-valuenow={currentTime}
                        aria-valuetext={`${formatTime(currentTime)} of ${formatTime(duration)}`}
                        className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-lime-400"
                    />

                    <div className="flex items-center justify-center gap-6 mt-4">
                        <button
                            onClick={togglePlay}
                            aria-label={isPlaying ? 'Pause audio' : 'Play audio'}
                            className="w-16 h-16 bg-lime-400 rounded-full flex items-center justify-center text-black hover:bg-lime-500 transition-colors shadow-lg shadow-lime-400/20"
                        >
                            {isPlaying ? (
                                <Pause className="w-8 h-8 fill-current" />
                            ) : (
                                <Play className="w-8 h-8 fill-current ml-1" />
                            )}
                        </button>
                    </div>

                    <div className="grid grid-cols-1 gap-4 mt-8 pt-8 border-t border-gray-800">
                        <button
                            onClick={() => setIsExportModalOpen(true)}
                            aria-label="Exportar música (MP3 ou Stems)"
                            className="flex items-center justify-center gap-2 px-4 py-3 bg-gray-800 rounded-lg hover:bg-gray-700 transition-colors text-white font-medium w-full"
                        >
                            <Download className="w-4 h-4" />
                            Exportar / Baixar
                        </button>

                        <button
                            onClick={() => setIsShareModalOpen(true)}
                            aria-label="Compartilhar esta música"
                            className="flex items-center justify-center gap-2 px-4 py-3 bg-gray-800 rounded-lg hover:bg-gray-700 transition-colors text-white font-medium w-full"
                        >
                            <Share2 className="w-4 h-4" />
                            Compartilhar
                        </button>
                    </div>

                    <div className="flex gap-3 mt-4">
                        <button
                            className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-gray-800 rounded-lg hover:bg-gray-700 transition-colors text-white"
                        >
                            <Heart className="w-4 h-4" />
                            Curtir
                        </button>
                        <button
                            className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-gray-800 rounded-lg hover:bg-gray-700 transition-colors text-white"
                        >
                            <MessageCircle className="w-4 h-4" />
                            Comentar
                        </button>
                    </div>

                    <button
                        onClick={onReset}
                        className="mt-4 text-sm text-gray-500 hover:text-white transition-colors text-center"
                    >
                        Criar Nova Música
                    </button>
                </div>
            </div>

            <ExportModal
                isOpen={isExportModalOpen}
                onClose={() => setIsExportModalOpen(false)}
                audioUrl={audioUrl}
            />

            {track && (
                <ShareModal
                    isOpen={isShareModalOpen}
                    onClose={() => setIsShareModalOpen(false)}
                    track={{
                        name: track.name,
                        genre: track.metadata.genre,
                        vibe: track.metadata.vibe,
                        bpm: track.metadata.bpm,
                        duration: track.duration,
                        audioUrl: track.audioUrl,
                        timestamp: track.timestamp
                    }}
                />
            )}
        </>
    );
}
