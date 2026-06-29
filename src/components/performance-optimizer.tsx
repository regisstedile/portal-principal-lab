// src/components/performance-optimizer.tsx
'use client';

import { useEffect } from 'react';
import { optimizeCoreWebVitals, preloadResource } from '@/lib/performance-utils';

interface PerformanceOptimizerProps {
  children: React.ReactNode;
}

export default function PerformanceOptimizer({ children }: PerformanceOptimizerProps) {
  useEffect(() => {
    // Otimiza Core Web Vitals
    optimizeCoreWebVitals();
    
    // Geist font is loaded via next/font/google — no manual preload needed
  }, []);

  return <>{children}</>;
}