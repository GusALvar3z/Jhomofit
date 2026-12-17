export interface WhatsAppReminderInput {
  phone?: string | null;
  clientName: string;
  renewalDate?: string | null;
  /** Días hasta el vencimiento: negativo si ya venció, 0 si vence hoy. */
  days?: number | null;
  amount?: number | null;
  currency?: string;
  brandName?: string | null;
}

/**
 * Convierte un teléfono peruano a formato internacional sin signos.
 * Acepta 9 dígitos móviles, con prefijo 51 o con 0 inicial.
 * Devuelve null cuando no es un móvil reconocible.
 */
export function normalizeWhatsAppPhone(phone?: string | null): string | null {
  let digits = String(phone ?? '').replace(/\D/g, '');
  if (!digits) return null;

  if (digits.startsWith('00')) digits = digits.slice(2);

  if (digits.length === 11 && digits.startsWith('51') && digits[2] === '9') {
    return digits;
  }

  if (digits.length === 9 && digits.startsWith('9')) {
    return `51${digits}`;
  }

  if (digits.length === 10 && digits.startsWith('09')) {
    return `51${digits.slice(1)}`;
  }

  return null;
}

function formatReminderDate(value?: string | null): string | null {
  const raw = String(value ?? '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null;

  const [year, month, day] = raw.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date.toLocaleDateString('es-PE', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

function formatAmount(amount: number, currency: string): string {
  const prefix = currency === 'PEN' ? 'S/ ' : `${currency} `;
  return `${prefix}${amount.toFixed(2)}`;
}

/**
 * Redacta un recordatorio breve y neutral. No incluye diagnósticos ni
 * información clínica: solo nombre, vencimiento y monto de renovación.
 */
export function buildReminderMessage(input: WhatsAppReminderInput): string {
  const name = String(input.clientName ?? '').trim() || 'hola';
  const brand = String(input.brandName ?? '').trim();
  const intro = brand
    ? `Hola ${name}, te escribo de ${brand}.`
    : `Hola ${name}, te escribo por tu membresía.`;

  const date = formatReminderDate(input.renewalDate);
  const days = typeof input.days === 'number' && Number.isFinite(input.days) ? input.days : null;

  let situation: string;
  if (date && days !== null && days < 0) {
    situation = `Tu membresía venció el ${date}.`;
  } else if (date && days === 0) {
    situation = `Tu membresía vence hoy (${date}).`;
  } else if (date && days !== null && days > 0) {
    situation = `Tu membresía vence el ${date} (en ${days} ${days === 1 ? 'día' : 'días'}).`;
  } else if (date) {
    situation = `Tu membresía figura con vencimiento el ${date}.`;
  } else {
    situation = 'Quisiera coordinar la renovación de tu membresía.';
  }

  const amount = Number(input.amount);
  const currency = String(input.currency ?? 'PEN').trim() || 'PEN';
  const amountLine =
    Number.isFinite(amount) && amount > 0
      ? `Monto de renovación: ${formatAmount(amount, currency)}.`
      : null;

  return [intro, situation, amountLine, '¿Coordinamos la renovación? ¡Gracias!']
    .filter(Boolean)
    .join('\n');
}

/**
 * Genera el enlace de WhatsApp con el mensaje prellenado. Devuelve null si el
 * teléfono no permite abrir un chat directo; la app no envía nada sola.
 */
export function buildWhatsAppReminder(input: WhatsAppReminderInput): string | null {
  const phone = normalizeWhatsAppPhone(input.phone);
  if (!phone) return null;

  const message = buildReminderMessage(input);
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}
