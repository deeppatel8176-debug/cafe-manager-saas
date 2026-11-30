import type { Metadata } from 'next';
import './globals.css';
import { Sidebar } from '@/components/layout/sidebar';
import { Header } from '@/components/layout/header';
import { BottomNav } from '@/components/layout/bottom-nav';
import { ToastContainer } from '@/components/ui/toast';

export const metadata: Metadata = {
  title: 'Pie Cafe — Management & POS Suite',
  description: 'Enterprise Indian Cafe Management, GST Invoicing, KDS & Point of Sale System',
  icons: {
    icon: [
      { url: '/icon.png', type: 'image/png' },
      { url: '/logo.png', type: 'image/png' },
    ],
    shortcut: '/icon.png',
    apple: '/logo.png',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="antialiased min-h-screen bg-[#FDFBF7] text-zinc-900 flex overflow-hidden">
        {/* Persistent Petpooja-inspired Sidebar */}
        <Sidebar />

        {/* Content Viewport */}
        <div className="flex-1 flex flex-col h-screen overflow-hidden">
          <Header />
          <main className="flex-1 overflow-y-auto bg-[#FDFBF7] pb-16 md:pb-0 scroll-smooth">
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

