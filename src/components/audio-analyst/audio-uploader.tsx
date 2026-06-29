"use client";

import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, Music, Loader2, Disc3, Headphones, Piano, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  AnalysisType,
  ANALYSIS_TYPES,
  ANALYSIS_TYPE_LABELS,
  ANALYSIS_TYPE_DESCRIPTIONS
} from '@/lib/types/audio-analysis';

interface AudioUploaderProps {
  onAnalyze: (file: File, analysisType: AnalysisType) => Promise<void>;
  isAnalyzing: boolean;
}

const ANALYSIS_TYPE_ICONS = {
  standard: Sparkles,
  producer: Disc3,
  dj: Headphones,
  musician: Piano,
} as const;

const MAX_FILE_SIZE = 4.5 * 1024 * 1024; // 4.5MB (Vercel Limit)

export function AudioUploader({ onAnalyze, isAnalyzing }: AudioUploaderProps) {
  const [file, setFile] = useState<File | null>(null);
  const [analysisType, setAnalysisType] = useState<AnalysisType>('standard');
  const [fileError, setFileError] = useState<string | null>(null);

  const onDrop = useCallback((acceptedFiles: File[], rejectedFiles: any[]) => {
    setFileError(null);

    if (rejectedFiles?.length > 0) {
      setFileError('Tipo de arquivo inválido. Por favor, envie arquivos MP3, WAV, M4A ou OGG.');
      return;
    }

    if (acceptedFiles?.length > 0) {
      const selectedFile = acceptedFiles[0];

      // Check file size BEFORE setting
      if (selectedFile.size > MAX_FILE_SIZE) {
        setFileError(`Arquivo muito grande (${(selectedFile.size / 1024 / 1024).toFixed(2)} MB). Tamanho máximo: 4.5MB.`);
        setFile(null);
        return;
      }

      setFile(selectedFile);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'audio/*': ['.mp3', '.wav', '.m4a', '.ogg']
    },
    maxFiles: 1,
    maxSize: MAX_FILE_SIZE,
    disabled: isAnalyzing
  });

  const handleAnalyze = () => {
    if (file && file.size <= MAX_FILE_SIZE) {
      setFileError(null);
      onAnalyze(file, analysisType);
    }
  };

  return (
    <div className="w-full max-w-3xl mx-auto space-y-6">
      {/* Analysis Type Selector */}
      <div className="space-y-3">
        <label className="block text-sm font-medium text-gray-300">
          Tipo de Análise
        </label>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {Object.values(ANALYSIS_TYPES).map((type) => {
            const Icon = ANALYSIS_TYPE_ICONS[type];
            const isSelected = analysisType === type;

            return (
              <button
                key={type}
                onClick={() => setAnalysisType(type)}
                disabled={isAnalyzing}
                className={cn(
                  "relative p-4 rounded-xl border-2 text-left transition-all duration-200",
                  "disabled:opacity-50 disabled:cursor-not-allowed",
                  isSelected
                    ? "border-lime-400 bg-lime-400/10"
                    : "border-gray-700 hover:border-gray-600 hover:bg-gray-800/50"
                )}
              >
                <div className="flex items-start gap-3">
                  <div className={cn(
                    "w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0",
                    isSelected ? "bg-lime-400 text-black" : "bg-gray-800 text-gray-400"
                  )}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className={cn(
                        "font-semibold text-sm",
                        isSelected ? "text-lime-400" : "text-white"
                      )}>
                        {ANALYSIS_TYPE_LABELS[type]}
                      </p>
                      {isSelected && (
                        <div className="w-2 h-2 rounded-full bg-lime-400 animate-pulse" />
                      )}
                    </div>
                    <p className="text-xs text-gray-400 mt-1 line-clamp-2">
                      {ANALYSIS_TYPE_DESCRIPTIONS[type]}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* File Upload Area */}
      <div
        {...getRootProps()}
        className={cn(
          "border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-all duration-200",
          isDragActive ? "border-lime-400 bg-lime-400/10" : "border-gray-700 hover:border-lime-400/50 hover:bg-gray-800/50",
          isAnalyzing && "opacity-50 cursor-not-allowed",
          fileError && "border-red-500/50 bg-red-500/5"
        )}
      >
        <input {...getInputProps()} />
        <div className="flex flex-col items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-gray-800 flex items-center justify-center">
            {file ? (
              <Music className="w-8 h-8 text-lime-400" />
            ) : (
              <Upload className="w-8 h-8 text-gray-400" />
            )}
          </div>
          <div>
            {file ? (
              <div className="space-y-1">
                <p className="text-lg font-medium text-white">{file.name}</p>
                <p className="text-sm text-gray-400">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
              </div>
            ) : (
              <div className="space-y-1">
                <p className="text-lg font-medium text-white">
                  {isDragActive ? "Solte o áudio aqui" : "Arraste e solte o arquivo de áudio"}
                </p>
                <p className="text-sm text-gray-400">MP3, WAV, M4A até 4.5MB</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Error Message */}
      {fileError && (
        <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-xl">
          <p className="text-red-400 text-sm font-medium text-center">
            ⚠️ {fileError}
          </p>
          <p className="text-red-300/70 text-xs text-center mt-2">
            Por favor, escolha um arquivo menor ou comprima seu áudio antes de enviar.
          </p>
        </div>
      )}

      {/* Analyze Button */}
      {file && !fileError && (
        <button
          onClick={handleAnalyze}
          disabled={isAnalyzing}
          className="w-full py-4 bg-gradient-to-r from-lime-400 to-emerald-500 hover:from-lime-500 hover:to-emerald-600 disabled:from-gray-700 disabled:to-gray-700 disabled:text-gray-400 text-black font-bold rounded-xl transition-all flex items-center justify-center gap-2"
        >
          {isAnalyzing ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Analisando com {ANALYSIS_TYPE_LABELS[analysisType]}...
            </>
          ) : (
            <>
              <Sparkles className="w-5 h-5" />
              Analisar com {ANALYSIS_TYPE_LABELS[analysisType]}
            </>
          )}
        </button>
      )}
    </div>
  );
}
