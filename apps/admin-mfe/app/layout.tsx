import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import '@mantine/core/styles.css';
import '@mantine/notifications/styles.css';
import './globals.css';
import { MantineProvider } from '@mantine/core';
import { ModalsProvider } from '@mantine/modals';
import { Notifications } from '@mantine/notifications';
import { theme } from '../styles/tokens';
import { AuthProvider } from '../context/AuthContext';
import { WebSocketProvider } from '../context/WebSocketContext';
import { AdminOrdersProvider } from '../context/AdminOrdersContext';
import { AdminShell } from '../components/AdminShell';

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Dashboard | PayLink',
  description: 'PayLink merchant portal for payment link generation and reconciliation.',
  icons: {
    icon: '/favicon.ico',
    apple: '/icon-192.png',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body>
        <MantineProvider theme={theme} defaultColorScheme="light">
          <ModalsProvider modalProps={{ withinPortal: false }}>
            <Notifications withinPortal={false} position="top-right" />
            <AuthProvider>
              <WebSocketProvider>
                <AdminOrdersProvider>
                  <AdminShell>{children}</AdminShell>
                </AdminOrdersProvider>
              </WebSocketProvider>
            </AuthProvider>
          </ModalsProvider>
        </MantineProvider>
      </body>
    </html>
  );
}
