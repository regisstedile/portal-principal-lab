// src/lib/performance-utils.ts

/**
 * Utilitários para otimização de performance
 */

// Função para importação preguiçosa otimizada com timeout
export function lazyImport<T>(
  importFunction: () => Promise<T>,
  timeoutMs: number = 10000
): Promise<T> {
  return Promise.race([
    importFunction(),
    new Promise<T>((_, reject) => 
      setTimeout(() => reject(new Error('Timeout na importação')), timeoutMs)
    )
  ]);
}

// Função para carregamento otimizado de recursos
export function preloadResource(url: string, as: 'script' | 'style' | 'image' | 'font' | 'fetch' | 'video' | 'audio') {
  if (typeof window === 'undefined') return;
  
  const link = document.createElement('link');
  link.rel = 'preload';
  link.href = url;
  link.as = as;
  
  // Adiciona à head para início do carregamento
  document.head.appendChild(link);
  
  // Remove após o carregamento para não poluir o DOM
  link.onload = () => document.head.removeChild(link);
  link.onerror = () => document.head.removeChild(link);
}

// Função para otimização de renderização com requestAnimationFrame
export function optimizedRender(renderFunction: () => void) {
  if (typeof window !== 'undefined') {
    requestAnimationFrame(() => {
      requestAnimationFrame(renderFunction);
    });
  } else {
    renderFunction();
  }
}

// Função para lazy loading de imagens (quando adicionadas)
export function initLazyImages() {
  if (typeof window !== 'undefined' && 'IntersectionObserver' in window) {
    const imageObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const img = entry.target as HTMLImageElement;
          if (img.dataset.src) {
            img.src = img.dataset.src;
            img.removeAttribute('data-src');
            observer.unobserve(img);
          }
        }
      });
    });
    
    // Observa todas as imagens com data-src
    document.querySelectorAll('img[data-src]').forEach(img => {
      imageObserver.observe(img);
    });
  }
}

// Função para otimizar o carregamento de fonts
export function initFontOptimization() {
  // Implementa font-display: swap via JavaScript como fallback
  if (typeof document !== 'undefined') {
    const style = document.createElement('style');
    style.textContent = `
      @font-face {
        font-family: 'CustomFont';
        src: url('');
        font-display: swap;
      }
    `;
    document.head.appendChild(style);
  }
}

// Função para otimizar o Core Web Vitals
export function optimizeCoreWebVitals() {
  // Prevenção de layout shift
  if (typeof document !== 'undefined') {
    // Adiciona placeholders para elementos que podem causar CLS
    document.addEventListener('DOMContentLoaded', () => {
      // Inicializa lazy loading de imagens
      initLazyImages();
      
      // Otimiza font loading
      initFontOptimization();
    });
  }
}