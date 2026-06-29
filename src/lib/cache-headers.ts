/**
 * Utilitários para headers de caching HTTP
 */

export const CACHE_HEADERS = {
  // Para dados estáticos que mudam raramente
  STATIC: {
    'Cache-Control': 'public, max-age=31536000, immutable', // 1 year
  },
  
  // Para dados que mudam periodicamente
  DYNAMIC_LONG: {
    'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400', // 1h cache, revalida por 24h adicionais
  },
  
  // Para dados que mudam com frequência
  DYNAMIC_SHORT: {
    'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=3600', // 5min cache, revalida por 1h adicional
  },
  
  // Para dados que não devem ser cacheados
  NO_CACHE: {
    'Cache-Control': 'no-cache, no-store, must-revalidate',
    'Pragma': 'no-cache',
    'Expires': '0',
  },
  
  // Para dados de API que podem ser cacheados brevemente
  API_SHORT: {
    'Cache-Control': 'public, s-maxage=60', // 1 minuto
  },
  
  // Para dados de API que mudam com frequência
  API_NO_CACHE: {
    'Cache-Control': 'no-cache',
  }
};

/**
 * Função para determinar headers apropriados baseado no tipo de conteúdo
 */
export function getCacheHeaders(contentType: 'static' | 'dynamic-long' | 'dynamic-short' | 'api-short' | 'api-no-cache' | 'no-cache'): Record<string, string> {
  switch(contentType) {
    case 'static':
      return CACHE_HEADERS.STATIC;
    case 'dynamic-long':
      return CACHE_HEADERS.DYNAMIC_LONG;
    case 'dynamic-short':
      return CACHE_HEADERS.DYNAMIC_SHORT;
    case 'api-short':
      return CACHE_HEADERS.API_SHORT;
    case 'api-no-cache':
    case 'no-cache':
      return CACHE_HEADERS.NO_CACHE;
    default:
      return CACHE_HEADERS.NO_CACHE;
  }
}