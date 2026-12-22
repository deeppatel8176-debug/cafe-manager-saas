import type { Metadata } from 'next';
import { Fraunces, DM_Sans } from 'next/font/google';
import './globals.css';
import { Sidebar } from '@/components/layout/sidebar';
import { Header } from '@/components/layout/header';
import { BottomNav } from '@/components/layout/bottom-nav';
import { ToastContainer } from '@/components/ui/toast';

const fraunces = Fraunces({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-serif-cafe',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans-cafe',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'CafeSync — Management & POS Suite',
  description: 'Enterprise Indian Cafe Management, GST Invoicing, KDS & Point of Sale System',
  manifest: '/manifest.json',
  icons: {
    icon: [
      { url: '/cafesync-icon.svg', type: 'image/svg+xml' },
      { url: '/icon.png', type: 'image/png', sizes: '512x512' },
    ],
    shortcut: '/icon.png',
    apple: '/icon.png',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${fraunces.variable} ${dmSans.variable}`}>
      <body className="antialiased min-h-screen bg-[#F7F8F5] text-[#1A2E05] flex overflow-hidden font-[family-name:var(--font-sans-cafe)]">
        {/* Persistent Minimal Sidebar */}
        <Sidebar />

        {/* Content Viewport */}
        <div className="flex-1 flex flex-col h-screen overflow-hidden">
          <Header />
          <main className="flex-1 overflow-y-auto bg-[#F7F8F5] pb-16 md:pb-0 scroll-smooth">
            {children}
          </main>
        </div>

        {/* Staff Mobile Bottom Navigation Bar (hidden on desktop) */}
        <BottomNav />

        {/* Global Toast Notifications */}
        <ToastContainer />
      </body>
    </html>
  );
}

