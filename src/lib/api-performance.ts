// src/lib/api-performance.ts

interface PerformanceMetric {
  url: string;
  method: string;
  startTime: number;
  endTime?: number;
  duration?: number;
  status?: number;
  error?: boolean;
}

class ApiPerformanceTracker {
  private metrics: PerformanceMetric[] = [];
  private enabled: boolean;

  constructor(enabled = true) {
    this.enabled = enabled;
  }

  startTracking(url: string, method: string = 'GET'): number {
    if (!this.enabled) return -1;
    
    const startTime = performance.now();
    const id = this.metrics.length;
    
    this.metrics.push({
      url,
      method,
      startTime,
    });
    
    return id;
  }

  endTracking(id: number, status?: number) {
    if (id < 0 || id >= this.metrics.length || !this.enabled) return;
    
    const metric = this.metrics[id];
    if (metric) {
      metric.endTime = performance.now();
      metric.duration = metric.endTime - metric.startTime;
      metric.status = status;
      
      // Log da métrica
      console.log(`API Call: ${metric.method} ${metric.url} - ${metric.duration.toFixed(2)}ms - Status: ${status}`);
      
      // Verifica se a chamada foi lenta (acima de 1000ms)
      if (metric.duration > 1000) {
        console.warn(`API Call lenta detectada: ${metric.method} ${metric.url} - ${metric.duration.toFixed(2)}ms`);
      }
    }
  }

  getSlowestCalls(threshold = 1000): PerformanceMetric[] {
    return this.metrics
      .filter(metric => metric.duration && metric.duration > threshold)
      .sort((a, b) => (b.duration || 0) - (a.duration || 0));
  }

  getMetrics() {
    return [...this.metrics];
  }

  clearMetrics() {
    this.metrics = [];
  }
}

// Instância singleton do tracker
export const apiPerformanceTracker = new ApiPerformanceTracker();

// Função utilitária para fazer chamadas de API com monitoramento de performance
export async function fetchWithPerformance(
  input: RequestInfo | URL, 
  init?: RequestInit
): Promise<Response> {
  const url = typeof input === 'string' ? input : input.toString();
  const method = init?.method || 'GET';
  
  const metricId = apiPerformanceTracker.startTracking(url, method);
  let response: Response | null = null;
  
  try {
    response = await fetch(input, init);
    apiPerformanceTracker.endTracking(metricId, response.status);
    return response;
  } catch (error) {
    apiPerformanceTracker.endTracking(metricId, 0); // 0 indica erro
    throw error;
  }
}