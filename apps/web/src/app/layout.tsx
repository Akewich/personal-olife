import type { Metadata, Viewport } from 'next';
import { Kanit } from 'next/font/google';
import type { ReactNode } from 'react';
import { th } from '@/i18n/th';
import { ThemeProvider } from 'next-themes';
import { Toaster } from '@/components/ui/sonner';
import './globals.css';

const kanit = Kanit({
  subsets: ['latin', 'thai'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-kanit',
  display: 'swap',
});

export const metadata: Metadata = { title: th.appTitle };
export const viewport: Viewport = { themeColor: '#f5f7fc' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="th" className={kanit.variable} suppressHydrationWarning>
      <body>
        <ThemeProvider attribute="class" defaultTheme="system" disableTransitionOnChange>
          {children}
          <Toaster position="top-center" />
        </ThemeProvider>
      </body>
    </html>
  );
}
