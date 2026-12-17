'use client';

import { useState, useEffect, useRef, type FormEvent } from 'react';
import { Shield, Database, Download, AlertTriangle, Lock, Upload } from 'lucide-react';

interface BackupInfo {
  filename: string;
  sha256: string;
  bytes: number;
  createdAt: string;
}

interface RestoreResult {
  restored: {
    filename: string;
    bytes: number;
    sha256: string;
    format: 'db' | 'zip';
    photos: number;
    photoBytes: number;
  };
  safetyBackup: {
    filename: string;
    path: string;
    bytes: number;
    sha256: string;
    photosPath: string | null;
  };
  counts: Record<string, number>;
}

interface AuditLog {
  id: string;
  timestamp: string;
  action: string;
  entityAffected: string;
  details?: string;
}

const LAST_BACKUP_KEY = 'jhomofit:last-backup';

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatBackupDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('es-PE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function SecurityPanel() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [downloadingBackup, setDownloadingBackup] = useState<'db' | 'zip' | null>(null);
  const [backupError, setBackupError] = useState('');
  const [lastBackup, setLastBackup] = useState<BackupInfo | null>(null);
  const [restoreFile, setRestoreFile] = useState<File | null>(null);
  const [restoreConfirm, setRestoreConfirm] = useState('');
  const [restoring, setRestoring] = useState(false);
  const [restoreError, setRestoreError] = useState('');
  const [restoreResult, setRestoreResult] = useState<RestoreResult | null>(null);
  const restoreInputRef = useRef<HTMLInputElement>(null);

  const loadLogs = () => {
    fetch('/api/audit-logs')
      .then(res => res.json())
      .then(data => setLogs(Array.isArray(data) ? (data as AuditLog[]) : []))
      .catch(err => console.error(err));
  };

  useEffect(() => {
    loadLogs();
    try {
      const stored = localStorage.getItem(LAST_BACKUP_KEY);
      if (stored) setLastBackup(JSON.parse(stored) as BackupInfo);
    } catch {
      // Si el navegador bloquea localStorage, simplemente no mostramos el último backup.
    }
  }, []);

  const downloadBackup = async (format: 'db' | 'zip') => {
    setBackupError('');
    setDownloadingBackup(format);

    try {
      const res = await fetch(format === 'zip' ? '/api/backup?format=zip' : '/api/backup');
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'No se pudo generar el respaldo.');
      }

      const sha256 = res.headers.get('x-backup-sha256') || '';
      const disposition = res.headers.get('content-disposition') || '';
      const filenameMatch = disposition.match(/filename="?([^";]+)"?/i);
      const filename = filenameMatch?.[1] || `jhomofit-backup-${Date.now()}.${format}`;
      const blob = await res.blob();

      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);

      const info: BackupInfo = {
        filename,
        sha256,
        bytes: blob.size,
        createdAt: new Date().toISOString(),
      };
      setLastBackup(info);
      try {
        localStorage.setItem(LAST_BACKUP_KEY, JSON.stringify(info));
      } catch {
        // El backup ya se descargó; guardar el historial local es opcional.
      }
      loadLogs();
    } catch (error) {
      setBackupError(error instanceof Error ? error.message : 'No se pudo generar el respaldo.');
    } finally {
      setDownloadingBackup(null);
    }
  };

  const restoreBackup = async () => {
    setRestoreError('');
    setRestoreResult(null);

    if (!restoreFile) {
      setRestoreError('Selecciona un archivo .db o .zip para restaurar.');
      return;
    }

    if (restoreConfirm.trim().toUpperCase() !== 'RESTAURAR') {
      setRestoreError('Escribe RESTAURAR para habilitar la restauración.');
      return;
    }

    const confirmed = window.confirm(
      'Se reemplazarán TODOS los datos actuales por los del respaldo. Un ZIP también reemplazará las fotos. Antes se guardará una copia de seguridad automática. ¿Continuar?'
    );
    if (!confirmed) return;

    setRestoring(true);
    try {
      const formData = new FormData();
      formData.append('file', restoreFile);

      const res = await fetch('/api/restore', { method: 'POST', body: formData });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.error || 'No se pudo restaurar el respaldo.');
      }

      setRestoreResult(data as RestoreResult);
      setRestoreFile(null);
      setRestoreConfirm('');
      if (restoreInputRef.current) restoreInputRef.current.value = '';
      loadLogs();
    } catch (error) {
      setRestoreError(error instanceof Error ? error.message : 'No se pudo restaurar el respaldo.');
    } finally {
      setRestoring(false);
    }
  };

  const changePassword = async (event: FormEvent) => {
    event.preventDefault();
    setPasswordMessage('');
    setPasswordError('');

    if (!passwordForm.currentPassword || !passwordForm.newPassword) {
      setPasswordError('Completa la contraseña actual y la nueva.');
      return;
    }

    if (passwordForm.newPassword.length < 8) {
      setPasswordError('La nueva contraseña debe tener al menos 8 caracteres.');
      return;
    }

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError('La confirmación no coincide con la nueva contraseña.');
      return;
    }

    setSavingPassword(true);
    const res = await fetch('/api/password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      }),
    });
    setSavingPassword(false);
    const data = await res.json().catch(() => ({}));

    if (res.ok) {
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPasswordMessage('Contraseña actualizada. Usa la nueva en tu próximo inicio de sesión.');
      loadLogs();
    } else {
      setPasswordError(data.error || 'No se pudo actualizar la contraseña.');
    }
  };

  return (
    <div className="p-8 bg-[#0F0F12] rounded-2xl border border-zinc-800 text-white">
      <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
        <Shield className="text-[#FF5722]" /> Seguridad, Respaldos y Normativa ISO
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div className="p-6 bg-zinc-900 rounded-lg border border-zinc-800">
          <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
            <Database /> Respaldos (Backup)
          </h3>
          <p className="text-zinc-400 mb-4 text-sm">
            Descarga un snapshot consistente de SQLite (incluye WAL) con verificación SHA-256. El ZIP
            incluye también todas las fotos de progreso.
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => downloadBackup('zip')}
              disabled={downloadingBackup !== null}
              className="flex items-center gap-2 bg-[#FF5722] hover:bg-[#FA541C] text-white px-4 py-2 rounded disabled:opacity-60"
            >
              <Download size={18} />
              {downloadingBackup === 'zip' ? 'Generando ZIP...' : 'Respaldo completo (.zip)'}
            </button>
            <button
              onClick={() => downloadBackup('db')}
              disabled={downloadingBackup !== null}
              className="flex items-center gap-2 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 px-4 py-2 rounded disabled:opacity-60"
            >
              <Database size={18} />
              {downloadingBackup === 'db' ? 'Generando DB...' : 'Solo base (.db)'}
            </button>
          </div>
          {backupError && <p className="text-sm text-red-400 mt-3">{backupError}</p>}
          {lastBackup && (
            <div className="mt-4 p-3 bg-[#18181B] border border-zinc-800 rounded-xl text-xs text-zinc-400 space-y-1">
              <p className="text-zinc-200 font-semibold break-all">{lastBackup.filename}</p>
              <p>{formatBytes(lastBackup.bytes)} · {formatBackupDate(lastBackup.createdAt)}</p>
              <p className="font-mono break-all text-[11px] text-zinc-400">SHA-256: {lastBackup.sha256}</p>
            </div>
          )}
        </div>
        <div className="p-6 bg-zinc-900 rounded-lg border border-zinc-800">
          <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
            <AlertTriangle className="text-amber-500" /> Estado del Sistema
          </h3>
          {lastBackup ? (
            <div className="text-sm text-zinc-400 space-y-2">
              <p>
                Último backup: <span className="text-zinc-200 font-semibold">{formatBackupDate(lastBackup.createdAt)}</span>
              </p>
              <p>
                Tamaño: <span className="text-zinc-200 font-semibold">{formatBytes(lastBackup.bytes)}</span>
              </p>
              <p className="text-emerald-400 font-semibold">Hash SHA-256 registrado para verificación.</p>
            </div>
          ) : (
            <p className="text-zinc-400 text-sm">
              Aún no se ha descargado un respaldo desde este navegador.
            </p>
          )}
          <p className="text-xs text-zinc-400 mt-4">
            El .db se puede abrir con cualquier cliente SQLite, pero no contiene fotos. Para una
            recuperación completa usa el respaldo .zip.
          </p>
        </div>
      </div>

      <div className="p-6 bg-zinc-900 rounded-lg border border-red-500/30 mb-8">
        <h3 className="text-lg font-bold mb-1 flex items-center gap-2">
          <Upload className="text-red-400" size={20} /> Restaurar respaldo
        </h3>
        <p className="text-zinc-400 text-sm mb-4">
          Reemplaza todos los datos actuales con un archivo .db o .zip exportado por JHOMOFIT. El ZIP
          restaura también las fotos. Antes de sobrescribir se crea automáticamente un respaldo en{' '}
          <span className="font-mono text-zinc-300">data/backups/</span>.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <label className="text-xs text-zinc-400 space-y-1">
            Archivo .db o .zip
            <input
              ref={restoreInputRef}
              type="file"
              accept=".db,.zip,application/vnd.sqlite3,application/zip,application/octet-stream"
              onChange={(event) => {
                setRestoreFile(event.target.files?.[0] || null);
                setRestoreError('');
                setRestoreResult(null);
              }}
              className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-4 py-3 text-white text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-zinc-800 file:px-3 file:py-2 file:text-zinc-200"
            />
          </label>
          <label className="text-xs text-zinc-400 space-y-1">
            Escribe <span className="font-mono text-red-300">RESTAURAR</span> para confirmar
            <input
              value={restoreConfirm}
              onChange={(event) => setRestoreConfirm(event.target.value)}
              placeholder="RESTAURAR"
              className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-4 py-3 text-white font-mono"
            />
          </label>
        </div>

        {restoreFile && (
          <p className="text-xs text-zinc-400 mt-3">
            Seleccionado: <span className="text-zinc-200 font-semibold">{restoreFile.name}</span> ·{' '}
            {formatBytes(restoreFile.size)}
          </p>
        )}

        <button
          onClick={restoreBackup}
          disabled={restoring || !restoreFile || restoreConfirm.trim().toUpperCase() !== 'RESTAURAR'}
          className="mt-4 flex items-center gap-2 bg-red-600 hover:bg-red-500 text-white font-bold px-4 py-2 rounded disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Upload size={18} /> {restoring ? 'Restaurando...' : 'Restaurar respaldo'}
        </button>

        {restoreError && (
          <p className="text-sm text-red-400 mt-3 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3">
            {restoreError}
          </p>
        )}

        {restoreResult && (
          <div className="mt-4 p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-sm text-emerald-100 space-y-3">
            <p className="text-emerald-300 font-bold">Restauración completada</p>
            <p>
              Archivo restaurado: <span className="font-semibold">{restoreResult.restored.filename}</span> ·{' '}
              {formatBytes(restoreResult.restored.bytes)}
            </p>
            {restoreResult.restored.format === 'zip' && (
              <p className="text-xs text-emerald-200/80">
                Fotos restauradas: <span className="font-semibold">{restoreResult.restored.photos}</span>{' '}
                ({formatBytes(restoreResult.restored.photoBytes)})
              </p>
            )}
            <p className="text-xs text-emerald-200/80 break-all">
              SHA-256 restaurado: <span className="font-mono">{restoreResult.restored.sha256}</span>
            </p>
            <div className="bg-black/20 border border-emerald-500/20 rounded-xl p-3 text-xs space-y-1">
              <p className="font-semibold text-emerald-200">Respaldo previo de seguridad:</p>
              <p className="font-mono break-all">{restoreResult.safetyBackup.path}</p>
              <p>
                {formatBytes(restoreResult.safetyBackup.bytes)} · SHA-256{' '}
                <span className="font-mono break-all">{restoreResult.safetyBackup.sha256}</span>
              </p>
              {restoreResult.safetyBackup.photosPath && (
                <p className="text-xs break-all">
                  Fotos anteriores: <span className="font-mono">{restoreResult.safetyBackup.photosPath}</span>
                </p>
              )}
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {[
                ['Clients', 'Alumnos'],
                ['WorkoutDays', 'Días de rutina'],
                ['Anthropometrics', 'Antropometrías'],
                ['WorkoutLogs', 'Registros'],
                ['Payments', 'Pagos'],
                ['Users', 'Usuarios'],
                ['Templates', 'Plantillas'],
              ].map(([key, label]) => (
                <div key={key} className="bg-black/20 border border-emerald-500/20 rounded-lg px-3 py-2">
                  <p className="text-[10px] uppercase tracking-wider text-emerald-300/80">{label}</p>
                  <p className="font-black text-white">{restoreResult.counts[key] ?? 0}</p>
                </div>
              ))}
            </div>
            <p className="text-xs text-emerald-200/80">
              Si el respaldo contiene otro usuario o contraseña, usa esas credenciales en tu próximo
              inicio de sesión.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-4 py-2 rounded-xl"
            >
              Recargar aplicación
            </button>
          </div>
        )}
      </div>

      <div className="p-6 bg-zinc-900 rounded-lg border border-zinc-800 mb-8">
        <h3 className="text-lg font-bold mb-1 flex items-center gap-2">
          <Lock className="text-[#FF5722]" size={20} /> Cambiar contraseña
        </h3>
        <p className="text-zinc-400 text-sm mb-4">
          La nueva contraseña debe tener al menos 8 caracteres y ser distinta a la actual.
        </p>

        <form onSubmit={changePassword} className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <label className="text-xs text-zinc-400 space-y-1">
            Contraseña actual
            <input
              type="password"
              autoComplete="current-password"
              value={passwordForm.currentPassword}
              onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
              className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-4 py-3 text-white"
            />
          </label>
          <label className="text-xs text-zinc-400 space-y-1">
            Nueva contraseña
            <input
              type="password"
              autoComplete="new-password"
              value={passwordForm.newPassword}
              onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
              className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-4 py-3 text-white"
            />
          </label>
          <label className="text-xs text-zinc-400 space-y-1">
            Confirmar nueva contraseña
            <input
              type="password"
              autoComplete="new-password"
              value={passwordForm.confirmPassword}
              onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
              className="w-full bg-[#18181B] border border-zinc-700 rounded-xl px-4 py-3 text-white"
            />
          </label>

          <div className="md:col-span-3 flex flex-col md:flex-row md:items-center gap-3">
            <button
              type="submit"
              disabled={savingPassword}
              className="bg-[#FF5722] hover:bg-[#FA541C] text-white font-bold px-5 py-3 rounded-xl disabled:opacity-60"
            >
              {savingPassword ? 'Guardando...' : 'Actualizar contraseña'}
            </button>
            {passwordMessage && <p className="text-sm text-emerald-400">{passwordMessage}</p>}
            {passwordError && <p className="text-sm text-red-400">{passwordError}</p>}
          </div>
        </form>
      </div>

      <div className="mt-8">
        <h3 className="text-xl font-bold mb-4">Registro de Auditoría (AuditLogs)</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-zinc-400">
            <thead className="text-white border-b border-zinc-800">
              <tr>
                <th className="py-2">Fecha</th>
                <th className="py-2">Acción</th>
                <th className="py-2">Entidad</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id} className="border-b border-zinc-800">
                  <td className="py-2">{log.timestamp}</td>
                  <td className="py-2">{log.action}</td>
                  <td className="py-2">{log.entityAffected}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
