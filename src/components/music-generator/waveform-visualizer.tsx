// src/components/music-generator/waveform-visualizer.tsx
'use client';

import { useEffect, useRef, useState } from 'react';

interface WaveformVisualizerProps {
  audioUrl: string;
  isPlaying: boolean;
  className?: string;
}

export function WaveformVisualizer({ audioUrl, isPlaying, className = '' }: WaveformVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<HTMLAudioElement | null>(null);
  const animationFrameRef = useRef<number>(0);
  const [hasPermission, setHasPermission] = useState(true);

  // Create a simulated waveform when we don't have actual audio data
  const drawSimulatedWaveform = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    // Clear canvas
    ctx.clearRect(0, 0, width, height);

    // Create a dynamic waveform based on simulation
    ctx.beginPath();
    ctx.moveTo(0, height / 2);

    // Draw a dynamic waveform based on time
    const time = Date.now() / 200;
    for (let x = 0; x < width; x += 2) {
      // Create a more complex waveform with multiple sine waves
      const y1 = Math.sin(x * 0.02 + time) * 30;
      const y2 = Math.sin(x * 0.05 + time * 1.3) * 15;
      const y3 = Math.sin(x * 0.08 + time * 0.7) * 10;
      const y = y1 + y2 + y3;

      ctx.lineTo(x, height / 2 + y);
    }

    ctx.strokeStyle = '#a3e635'; // lime-400
    ctx.lineWidth = 2;
    ctx.stroke();
  };

  // Simulate the animation loop for the waveform
  useEffect(() => {
    if (!isPlaying) {
      // If not playing, cancel any existing animation
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      return;
    }

    const animate = () => {
      drawSimulatedWaveform();
      animationFrameRef.current = requestAnimationFrame(animate);
    };

    animationFrameRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isPlaying]);

  // Handle canvas resize
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resizeCanvas = () => {
      canvas.width = canvas.clientWidth;
      canvas.height = canvas.clientHeight;
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    return () => {
      window.removeEventListener('resize', resizeCanvas);
    };
  }, []);

  // Draw initial waveform
  useEffect(() => {
    drawSimulatedWaveform();
  }, []);

  return (
    <div className={`w-full h-full ${className}`}>
      <canvas
        ref={canvasRef}
        className="w-full h-full rounded-lg"
        style={{ background: 'rgba(31, 41, 55, 0.5)' }} // bg-gray-800/50
      />
    </div>
  );
}