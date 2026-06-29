// src/lib/web-vitals.ts
import type { Metric } from 'web-vitals';

type ReportHandler = (metric: Metric) => void;

// Função para reportar Web Vitals para análise
export const reportWebVitals = (onPerfEntry?: ReportHandler) => {
  if (onPerfEntry && onPerfEntry instanceof Function) {
    import('web-vitals').then(({ onCLS, onINP, onFCP, onLCP, onTTFB }) => {
      onCLS(onPerfEntry);
      onINP(onPerfEntry);
      onFCP(onPerfEntry);
      onLCP(onPerfEntry);
      onTTFB(onPerfEntry);
    });
  }
};

// Função para registrar métricas de performance personalizadas
export const logPerformanceMetrics = () => {
  if (typeof window !== 'undefined') {
    // Registra quando a página está completamente carregada
    window.addEventListener('load', () => {
      const loadTime = window.performance.timing.loadEventEnd - window.performance.timing.navigationStart;
      console.log(`Tempo de carregamento completo: ${loadTime}ms`);
    });

    // Mede o tempo até que o DOM esteja pronto
    if (document.readyState === 'complete') {
      const domReadyTime = window.performance.timing.domContentLoadedEventEnd - window.performance.timing.navigationStart;
      console.log(`Tempo até DOM pronto: ${domReadyTime}ms`);
    } else {
      document.addEventListener('DOMContentLoaded', () => {
        const domReadyTime = window.performance.timing.domContentLoadedEventEnd - window.performance.timing.navigationStart;
        console.log(`Tempo até DOM pronto: ${domReadyTime}ms`);
      });
    }
  }
};

// Função para medir performance de componentes específicos
export const measureComponentRender = (componentName: string, callback: () => void) => {
  if (typeof window !== 'undefined') {
    const start = performance.now();
    callback();
    const end = performance.now();
    console.log(`${componentName} renderizado em ${end - start}ms`);
  }
};

// Função para capturar Largest Contentful Paint (LCP) manualmente
export const trackLCP = () => {
  if ('largestContentfulPaint' in window) {
    new PerformanceObserver((entryList) => {
      const entries = entryList.getEntries();
      const lastEntry = entries[entries.length - 1];
      console.log(`LCP: ${lastEntry?.startTime}ms`);
    }).observe({ entryTypes: ['largest-contentful-paint'] });
  }
};