import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildReminderMessage,
  buildWhatsAppReminder,
  normalizeWhatsAppPhone,
} from '../lib/whatsapp.ts';

const base = {
  clientName: 'Valentina Ríos',
  renewalDate: '2026-11-30',
  days: -14,
  amount: 300,
  currency: 'PEN',
  brandName: 'JHOMOFIT STUDIO',
};

describe('Recordatorios por WhatsApp', () => {
  it('normaliza móviles peruanos con espacios, prefijo o cero inicial', () => {
    assert.equal(normalizeWhatsAppPhone('+51 988776655'), '51988776655');
    assert.equal(normalizeWhatsAppPhone('988776655'), '51988776655');
    assert.equal(normalizeWhatsAppPhone('51988776655'), '51988776655');
    assert.equal(normalizeWhatsAppPhone('0988776655'), '51988776655');
    assert.equal(normalizeWhatsAppPhone('0051 988 776 655'), '51988776655');
    assert.equal(normalizeWhatsAppPhone('51-988-776-655'), '51988776655');
  });

  it('rechaza teléfonos ausentes, fijos o demasiado cortos', () => {
    assert.equal(normalizeWhatsAppPhone(''), null);
    assert.equal(normalizeWhatsAppPhone(null), null);
    assert.equal(normalizeWhatsAppPhone(undefined), null);
    assert.equal(normalizeWhatsAppPhone('12345'), null);
    assert.equal(normalizeWhatsAppPhone('5112345678'), null);
    assert.equal(normalizeWhatsAppPhone('abc'), null);
  });

  it('redacta un recordatorio de membresía vencida con monto y marca', () => {
    const message = buildReminderMessage(base);
    assert.match(message, /^Hola Valentina Ríos, te escribo de JHOMOFIT STUDIO\./);
    assert.match(message, /Tu membresía venció el 30 de noviembre de 2026\./);
    assert.match(message, /Monto de renovación: S\/ 300\.00\./);
    assert.match(message, /¿Coordinamos la renovación\?/);
  });

  it('distingue vencimiento hoy y futuro con singular o plural', () => {
    assert.match(
      buildReminderMessage({ ...base, days: 0 }),
      /Tu membresía vence hoy \(30 de noviembre de 2026\)\./
    );
    assert.match(
      buildReminderMessage({ ...base, days: 1 }),
      /vence el 30 de noviembre de 2026 \(en 1 día\)\./
    );
    assert.match(
      buildReminderMessage({ ...base, days: 5 }),
      /vence el 30 de noviembre de 2026 \(en 5 días\)\./
    );
  });

  it('omite el monto cuando es cero y no inventa vencimientos sin fecha', () => {
    const message = buildReminderMessage({
      ...base,
      renewalDate: null,
      days: null,
      amount: 0,
    });
    assert.match(message, /Quisiera coordinar la renovación de tu membresía\./);
    assert.doesNotMatch(message, /Monto de renovación/);
    assert.doesNotMatch(message, /venció|vence el/);
  });

  it('funciona sin marca registrada', () => {
    const message = buildReminderMessage({ ...base, brandName: null });
    assert.match(message, /^Hola Valentina Ríos, te escribo por tu membresía\./);
  });

  it('genera un enlace wa.me codificado y sin enviar nada', () => {
    const link = buildWhatsAppReminder({ ...base, phone: '+51 988 776 655' });
    assert.ok(link);
    assert.ok(link.startsWith('https://wa.me/51988776655?text='));
    assert.doesNotMatch(link, / /);

    const encoded = link.split('text=')[1];
    assert.equal(decodeURIComponent(encoded), buildReminderMessage(base));
  });

  it('escapa caracteres especiales del mensaje', () => {
    const link = buildWhatsAppReminder({
      ...base,
      clientName: 'Ana & Luis',
      phone: '988776655',
    });
    assert.ok(link);
    assert.match(link, /%26/);

    const text = decodeURIComponent(link.split('text=')[1]);
    assert.match(text, /Hola Ana & Luis/);
  });

  it('devuelve null sin teléfono válido y mantiene el enlace por debajo de 2000 caracteres', () => {
    assert.equal(buildWhatsAppReminder({ ...base, phone: null }), null);
    assert.equal(buildWhatsAppReminder({ ...base, phone: '12345' }), null);

    const link = buildWhatsAppReminder({ ...base, phone: '988776655' });
    assert.ok(link && link.length < 2000);
  });
});
