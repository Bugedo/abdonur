import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'Pedidos | Abdonur',
  manifest: '/admin-manifest.json',
  appleWebApp: { capable: true, title: 'Pedidos', statusBarStyle: 'black-translucent' },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: '#050505',
  viewportFit: 'cover',
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return children;
}
