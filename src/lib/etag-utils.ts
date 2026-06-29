import { createHash } from 'crypto';

/**
 * Gera um ETag para o conteúdo fornecido
 * @param content - Conteúdo para gerar a ETag
 * @returns ETag gerada para o conteúdo
 */
export function generateETag(content: any): string {
  // Converte o conteúdo para string para hashing
  const contentString = typeof content === 'string' ? content : JSON.stringify(content);
  // Gera hash SHA256 do conteúdo
  const hash = createHash('sha256').update(contentString).digest('hex');
  // Retorna ETag com prefixo W/ para weak validation (mais apropriado para conteúdo dinâmico)
  return `"${hash.substring(0, 16)}"`;
}

/**
 * Verifica se o ETag do cliente corresponde ao conteúdo atual (validação de condição)
 * @param clientETag - ETag fornecido pelo cliente
 * @param currentETag - ETag atual do conteúdo
 * @returns true se os ETags corresponderem
 */
export function validateETag(clientETag: string | null, currentETag: string): boolean {
  if (!clientETag) return false;
  // Remove prefixos como W/ se presentes para comparação
  const cleanClientETag = clientETag.replace(/^W\//, '').replace(/"/g, '');
  const cleanCurrentETag = currentETag.replace(/"/g, '');
  
  return cleanClientETag === cleanCurrentETag;
}

/**
 * Gera headers apropriados para caching condicional
 * @param content - Conteúdo para gerar ETag
 * @param maxAge - Tempo máximo de cache em segundos
 * @returns Headers de caching apropriados
 */
export function generateConditionalCacheHeaders(content: any, maxAge: number = 300): Record<string, string> {
  const etag = generateETag(content);
  
  return {
    'ETag': etag,
    'Cache-Control': `public, max-age=${maxAge}`,
    'Vary': 'Accept-Encoding',
  };
}