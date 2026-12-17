import './globals.css';
import type { Metadata } from 'next';
import { AppShell } from '@/components/AppShell';

export const metadata: Metadata = {
  title: 'JHOMOFIT STUDIO — Plataforma Local-First de Entrenamiento y Nutrición',
  description: 'Plataforma integral de escritorio para entrenamiento personal, ISAK y nutrición deportiva.',
  icons: {
    icon: '/logo-jhomofit.png',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" className="dark">
      <body className="flex min-h-screen bg-[#0F0F12] text-zinc-100">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
