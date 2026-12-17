import React from 'react';
import type { RenewalStatus } from '@/lib/renewal-alerts';

export function renewalDaysLabel(days: number | null): string {
  if (days === null) return 'Sin fecha';
  if (days < 0) return `Vencida ${Math.abs(days)} d`;
  if (days === 0) return 'Vence hoy';
  return `${days} días`;
}

const TONE: Record<RenewalStatus, string> = {
  vencida: 'bg-red-500/15 text-red-400',
  hoy: 'bg-amber-500/15 text-amber-400',
  por_vencer: 'bg-amber-500/15 text-amber-400',
  proxima: 'bg-yellow-500/10 text-yellow-300',
  al_dia: 'bg-emerald-500/15 text-emerald-400',
  sin_fecha: 'bg-zinc-700/40 text-zinc-400',
};

interface RenewalStatusBadgeProps {
  days: number | null;
  status: RenewalStatus;
  className?: string;
}

export function RenewalStatusBadge({ days, status, className = '' }: RenewalStatusBadgeProps) {
  return (
    <span className={`font-bold rounded-full whitespace-nowrap ${TONE[status]} ${className}`}>
      {renewalDaysLabel(days)}
    </span>
  );
}
