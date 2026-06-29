// src/components/performance-monitor.tsx
'use client';

import { useEffect } from 'react';
import { reportWebVitals, logPerformanceMetrics } from '@/lib/web-vitals';
import type { Metric } from 'web-vitals';



interface PerformanceMonitorProps {
  children: React.ReactNode;
}

export default function PerformanceMonitor({ children }: PerformanceMonitorProps) {
  useEffect(() => {
    // Registra as Web Vitals
    reportWebVitals((metric: Metric) => {
      // Aqui você pode enviar os dados para sua ferramenta de análise
      console.log(`${metric.name}: ${metric.value}`);

      // Exemplo de envio para uma ferramenta de análise de performance
      // (em produção, você substituiria por sua própria ferramenta de coleta)
      if (metric.name === 'FCP' && metric.value > 2500) {
        console.warn('First Contentful Paint demorou muito:', metric.value);
      }
      if (metric.name === 'LCP' && metric.value > 4000) {
        console.warn('Largest Contentful Paint demorou muito:', metric.value);
      }
      if (metric.name === 'CLS' && metric.value > 0.1) {
        console.warn('Cumulative Layout Shift está alto:', metric.value);
      }
      if (metric.name === 'INP' && metric.value > 500) {
        console.warn('Interaction to Next Paint está alto:', metric.value);
      }
      if (metric.name === 'TTFB' && metric.value > 600) {
        console.warn('Time to First Byte está alto:', metric.value);
      }
    });

    // Registra métricas de performance adicionais
    logPerformanceMetrics();
  }, []);

  return <>{children}</>;
}