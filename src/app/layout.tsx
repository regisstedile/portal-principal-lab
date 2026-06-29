import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import PerformanceMonitor from '@/components/performance-monitor';
import PerformanceOptimizer from '@/components/performance-optimizer';
import { ThemeProvider } from '@/components/theme-provider';
import { ThemeSwitcher } from '@/components/theme-switcher';
import { GlobalNav } from '@/components/nav/global-nav';

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Gerador de Personagens VEO-3 | Vídeos Realistas",
  description: "Crie personagens profissionais para vídeos realistas em 13 etapas. Gere prompts VEO-3 otimizados.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <PerformanceOptimizer>
            <PerformanceMonitor>
              <GlobalNav />
              <ThemeSwitcher />
              {children}
            </PerformanceMonitor>
          </PerformanceOptimizer>
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
