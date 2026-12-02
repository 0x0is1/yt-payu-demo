import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import '@mantine/core/styles.css';
import '@mantine/notifications/styles.css';
import './globals.css';
import { Box, Container, MantineProvider } from '@mantine/core';
import { Notifications } from '@mantine/notifications';
import { theme } from '../styles/tokens';
import { BrandWordmark } from '../components/BrandWordmark';

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Checkout | PayLink',
  description: 'PayLink secure checkout portal supporting UPI, Bank Transfer, and Razorpay International.',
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
          <div className="fitos-checkout-shell">
            <Notifications withinPortal={false} position="top-right" />
            <header className="fitos-checkout-header">
              <Container size={1120} py="sm" px="md">
                <BrandWordmark inverted />
              </Container>
            </header>
            <Box component="main" className="fitos-checkout-scroll">
              <div className="fitos-checkout-container">
                {children}
              </div>
            </Box>
          </div>
        </MantineProvider>
      </body>
    </html>
  );
}
