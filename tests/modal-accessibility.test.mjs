import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { handleModalKeydown } from '../lib/modal-accessibility.ts';

function focusable(name) {
  return {
    name,
    focused: 0,
    disabled: false,
    focus() {
      this.focused += 1;
    },
    getClientRects() {
      return [{}];
    },
  };
}

function modal(elements, activeElement) {
  return {
    focused: 0,
    ownerDocument: { activeElement },
    querySelectorAll() {
      return elements;
    },
    contains(element) {
      return elements.includes(element);
    },
    focus() {
      this.focused += 1;
    },
  };
}

function keyboardEvent(key, shiftKey = false) {
  return {
    key,
    shiftKey,
    isComposing: false,
    prevented: 0,
    preventDefault() {
      this.prevented += 1;
    },
  };
}

describe('Accesibilidad de teclado en modales', () => {
  it('cierra con Escape y evita que el evento continúe', () => {
    const event = keyboardEvent('Escape');
    let closed = 0;
    handleModalKeydown(event, modal([], null), () => closed += 1);

    assert.equal(closed, 1);
    assert.equal(event.prevented, 1);
  });

  it('mantiene Tab dentro del modal y vuelve del último al primer control', () => {
    const first = focusable('first');
    const last = focusable('last');
    const container = modal([first, last], last);
    const event = keyboardEvent('Tab');

    handleModalKeydown(event, container, () => assert.fail('Tab no debe cerrar'));

    assert.equal(first.focused, 1);
    assert.equal(event.prevented, 1);
  });

  it('mantiene Shift+Tab dentro del modal y vuelve del primero al último control', () => {
    const first = focusable('first');
    const last = focusable('last');
    const container = modal([first, last], first);
    const event = keyboardEvent('Tab', true);

    handleModalKeydown(event, container, () => assert.fail('Shift+Tab no debe cerrar'));

    assert.equal(last.focused, 1);
    assert.equal(event.prevented, 1);
  });

  it('recupera el foco si estaba fuera del modal', () => {
    const first = focusable('first');
    const outside = focusable('outside');
    const container = modal([first], outside);
    const event = keyboardEvent('Tab');

    handleModalKeydown(event, container, () => {});

    assert.equal(first.focused, 1);
    assert.equal(event.prevented, 1);
  });

  it('enfoca el propio diálogo cuando no tiene controles disponibles', () => {
    const container = modal([], null);
    const event = keyboardEvent('Tab');

    handleModalKeydown(event, container, () => {});

    assert.equal(container.focused, 1);
    assert.equal(event.prevented, 1);
  });

  it('ignora otras teclas y Escape durante una composición IME', () => {
    const event = keyboardEvent('Escape');
    event.isComposing = true;
    let closed = 0;
    handleModalKeydown(event, modal([], null), () => closed += 1);
    handleModalKeydown(keyboardEvent('Enter'), modal([], null), () => closed += 1);

    assert.equal(closed, 0);
    assert.equal(event.prevented, 0);
  });
});
