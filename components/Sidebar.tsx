'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { JhomofitLogo } from './JhomofitLogo';
import { useModalAccessibility } from '@/lib/use-modal-accessibility';
import {
  Dumbbell,
  Activity,
  Utensils,
  Settings,
  LayoutDashboard,
  Share2,
  Shield,
  Copy,
  LogOut,
  Menu,
  X,
  CreditCard,
  Wallet,
} from 'lucide-react';

export const Sidebar = () => {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const drawerRef = useModalAccessibility<HTMLElement>(open, () => setOpen(false));

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const navItems = [
    { label: 'Panel General', href: '/', icon: LayoutDashboard },
    { label: 'Membresías', href: '/memberships', icon: CreditCard },
    { label: 'Pagos', href: '/payments', icon: Wallet },
    { label: 'Biblioteca Ejercicios', href: '/exercises', icon: Dumbbell },
    { label: 'Constructor Rutinas', href: '/builder', icon: Share2 },
    { label: 'Antropometría ISAK', href: '/anthropometry', icon: Activity },
    { label: 'Nutrición Mifflin', href: '/nutrition', icon: Utensils },
    { label: 'Configuración White-Label', href: '/settings', icon: Settings },
    { label: 'Seguridad ISO', href: '/settings/security', icon: Shield },
    { label: 'Plantillas Maestras', href: '/templates', icon: Copy },
  ];

  const handleLogout = async () => {
    await fetch('/api/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  };

  const navContent = (
    <>
      <div className="px-4 py-3 bg-[#FF5722]/10 border-y border-[#FF5722]/20 mx-4 mt-4 rounded-xl flex items-center gap-3">
        <div className="w-2.5 h-2.5 rounded-full bg-[#FF5722] animate-pulse" />
        <div>
          <p className="text-xs font-bold text-white">Entrenador Jhoel Moises</p>
          <p className="text-[10px] text-zinc-400">Modo Local-First Activo</p>
        </div>
      </div>

      <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto" aria-label="Navegación principal">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === '/'
              ? pathname === '/'
              : pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3.5 py-3 rounded-xl font-medium text-sm transition-all duration-200 ${
                isActive
                  ? 'bg-[#FF5722] text-white shadow-lg shadow-[#FF5722]/30 font-semibold'
                  : 'text-zinc-400 hover:text-white hover:bg-zinc-800/60'
              }`}
            >
              <Icon size={18} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-zinc-800">
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold text-zinc-400 hover:text-white hover:bg-zinc-800 transition"
        >
          <LogOut size={15} /> Cerrar sesión
        </button>
        <p className="mt-3 text-xs text-zinc-400 text-center">
          Jhomofit Studio v1.0.0
          <br />
          Plataforma 100% Local
        </p>
      </div>
    </>
  );

  return (
    <>
      <div className="lg:hidden fixed top-0 inset-x-0 z-40 h-16 bg-[#0F0F12] border-b border-zinc-800 flex items-center justify-between px-4">
        <JhomofitLogo size={32} />
        <button
          onClick={() => setOpen(true)}
          aria-label="Abrir menú de navegación"
          className="p-2 rounded-xl text-zinc-300 hover:text-white hover:bg-zinc-800 transition"
        >
          <Menu size={22} />
        </button>
      </div>

      <aside className="hidden lg:flex w-64 bg-[#0F0F12] border-r border-zinc-800 flex-col h-screen sticky top-0">
        <div className="p-6 border-b border-zinc-800 flex items-center justify-between">
          <JhomofitLogo size={40} />
        </div>
        {navContent}
      </aside>

      {open && (
        <div className="lg:hidden fixed inset-0 z-50">
          <button
            className="absolute inset-0 bg-black/60"
            aria-label="Cerrar menú de navegación"
            onClick={() => setOpen(false)}
          />
          <aside
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Menú de navegación"
            tabIndex={-1}
            className="relative w-64 max-w-[80vw] bg-[#0F0F12] border-r border-zinc-800 flex flex-col h-full"
          >
            <div className="p-4 border-b border-zinc-800 flex items-center justify-between">
              <JhomofitLogo size={32} />
              <button
                onClick={() => setOpen(false)}
                aria-label="Cerrar menú de navegación"
                className="p-2 rounded-xl text-zinc-300 hover:text-white hover:bg-zinc-800 transition"
              >
                <X size={20} />
              </button>
            </div>
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
};
