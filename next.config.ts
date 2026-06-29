import type { NextConfig } from "next";

// Habilitar bundle analyzer em modo de build se a variável de ambiente estiver definida
const withBundleAnalyzer = require('@next/bundle-analyzer')({
  enabled: process.env.ANALYZE === 'true',
});

const nextConfig: NextConfig = {
  devIndicators: false,
  reactStrictMode: false,
  output: "standalone",
  serverExternalPackages: ["sharp", "onnxruntime-node", "better-sqlite3"],
  // Configuração para Turbopack (Next.js 16)
  turbopack: {},
  allowedDevOrigins: ["192.168.0.7"],
  experimental: {
    serverActions: {
      bodySizeLimit: '100mb',
    },
  },
  // Adicionando headers de segurança e performance
  async headers() {
    return [
      {
        // Aplica headers de segurança e performance para todas as páginas
        source: '/(.*)',
        headers: [
          // Security headers
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY', // ou 'SAMEORIGIN' se precisar de iframes
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'geolocation=(), microphone=(), camera=()',
          },
          // HSTS para segurança
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
        ],
      },
    ];
  },
};

// Exportar a configuração combinada com bundle analyzer
module.exports = withBundleAnalyzer(nextConfig);
