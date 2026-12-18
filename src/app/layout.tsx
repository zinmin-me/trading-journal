import type {Metadata, Viewport} from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: {default: 'Tradeon', template: '%s | Tradeon'},
  description: 'Tradeon is a focused workspace for trade review and performance analysis',
  applicationName: 'Tradeon',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#080d12',
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return <html lang="en" data-scroll-behavior="smooth"><body>{children}</body></html>;
}
