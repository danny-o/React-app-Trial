'use client'
// import { ThemeProvider } from '@/components/ThemeProvider';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BottomNavigation } from '@/components/BottomNavigation';
import './globals.css';
import { WorldAppProvider } from '@/contexts/WorldAppContext';

const queryClient = new QueryClient();

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <QueryClientProvider client={queryClient}>
          <WorldAppProvider>
            {children}
            {/* Show BottomNavigation on all pages except login */}
            {/* You can add logic to hide on login page later */}
            <BottomNavigation />
          </WorldAppProvider>
        </QueryClientProvider>
      </body>
    </html>
  );
}
