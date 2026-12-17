'use client';

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ImgHTMLAttributes,
  type ReactNode,
} from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { maskSensitiveValue } from '@/lib/privacy';

const STORAGE_KEY = 'jhomofit:privacy-mode';

interface PrivacyContextValue {
  enabled: boolean;
  toggle: () => void;
}

const PrivacyContext = createContext<PrivacyContextValue>({ enabled: false, toggle: () => {} });

export function usePrivacyMode() {
  return useContext(PrivacyContext);
}

export function PrivacyProvider({ children }: { children: ReactNode }) {
  // Empieza protegido para no exponer datos al rehidratar una sesión con privacidad guardada.
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    try {
      setEnabled(window.localStorage.getItem(STORAGE_KEY) === 'true');
    } catch {
      // La preferencia local es opcional si el navegador bloquea localStorage.
    }
  }, []);

  const toggle = () => {
    setEnabled((current) => {
      const next = !current;
      try {
        window.localStorage.setItem(STORAGE_KEY, String(next));
      } catch {
        // El modo sigue funcionando durante la sesión aunque no pueda persistirse.
      }
      return next;
    });
  };

  return <PrivacyContext.Provider value={{ enabled, toggle }}>{children}</PrivacyContext.Provider>;
}

export function PrivacyToggle() {
  const { enabled, toggle } = usePrivacyMode();
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={enabled}
      aria-label={enabled ? 'Desactivar modo privacidad' : 'Activar modo privacidad'}
      className="fixed bottom-4 right-4 z-40 flex min-h-11 items-center gap-2 rounded-2xl border border-zinc-700 bg-zinc-900/95 px-4 py-2.5 text-xs font-bold text-white shadow-2xl hover:border-[#FF5722]"
    >
      {enabled ? <Eye size={17} /> : <EyeOff size={17} />}
      {enabled ? 'Privacidad activa' : 'Modo privacidad'}
    </button>
  );
}

export function SensitiveText({ value, className }: { value: unknown; className?: string }) {
  const { enabled } = usePrivacyMode();
  return (
    <span className={className} aria-label={enabled ? 'Dato sensible oculto en modo privacidad' : undefined}>
      {maskSensitiveValue(value, enabled)}
    </span>
  );
}

export function SensitivePhoto({ alt, className, ...props }: ImgHTMLAttributes<HTMLImageElement>) {
  const { enabled } = usePrivacyMode();
  return (
    // Fotos locales y avatares dinámicos que no pueden declararse en la optimización estática de Next.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      {...props}
      alt={enabled ? 'Fotografía sensible oculta en modo privacidad' : alt}
      draggable={false}
      className={`${className ?? ''} ${enabled ? 'select-none blur-xl' : ''}`.trim()}
    />
  );
}
