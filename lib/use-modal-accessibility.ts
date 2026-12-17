'use client';

import { useEffect, useRef } from 'react';
import { getFocusableElements, handleModalKeydown } from './modal-accessibility';

export function useModalAccessibility<T extends HTMLElement>(
  isOpen: boolean,
  onClose: () => void
) {
  const containerRef = useRef<T>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!isOpen || !containerRef.current) return;

    const container = containerRef.current;
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusFrame = window.requestAnimationFrame(() => {
      const requestedInitial = container.querySelector<HTMLElement>('[data-modal-initial-focus]');
      const initial = requestedInitial ?? getFocusableElements(container)[0] ?? container;
      initial.focus({ preventScroll: true });
    });

    const onKeydown = (event: KeyboardEvent) => {
      handleModalKeydown(event, container, () => closeRef.current());
    };
    document.addEventListener('keydown', onKeydown);

    return () => {
      window.cancelAnimationFrame(focusFrame);
      document.removeEventListener('keydown', onKeydown);
      document.body.style.overflow = previousOverflow;
      if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    };
  }, [isOpen]);

  return containerRef;
}
