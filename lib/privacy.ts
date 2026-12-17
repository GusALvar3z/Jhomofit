export function maskSensitiveValue(value: unknown, enabled: boolean): string {
  if (enabled) return '••••••';
  return value === null || value === undefined ? '' : String(value);
}
