import type { Metadata } from 'next';
import './globals.css';
import { Sidebar } from '@/components/layout/sidebar';
import { Header } from '@/components/layout/header';
import { BottomNav } from '@/components/layout/bottom-nav';
import { ToastContainer } from '@/components/ui/toast';
import { ThemeToggle } from '@/components/ui/theme-toggle';

export const metadata: Metadata = {
  title: 'CafeSync — Management & POS Suite',
  description: 'Enterprise Indian Cafe Management, GST Invoicing, KDS & Point of Sale System',
  manifest: '/manifest.json',
  icons: {
    icon: [{ url: '/icon.png', type: 'image/png' }],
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
    <html lang="en">
      <body className="antialiased min-h-screen bg-[#F7F8F5] text-[#1A2E05] flex overflow-hidden">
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

        {/* Floating Light / Dark Mode Toggle */}
        <ThemeToggle />
      </body>
    </html>
  );
}

