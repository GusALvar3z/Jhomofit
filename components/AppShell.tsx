'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { Sidebar } from './Sidebar';
import { PrivacyProvider, PrivacyToggle } from './PrivacyMode';

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isLogin = pathname === '/login';

  if (isLogin) {
    return <>{children}</>;
  }

  return (
    <PrivacyProvider>
      <Sidebar />
      <PrivacyToggle />
      <main className="flex-1 min-w-0 overflow-y-auto min-h-screen p-4 pt-20 lg:p-8">{children}</main>
    </PrivacyProvider>
  );
}
