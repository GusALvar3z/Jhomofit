export function csvCell(value: unknown): string {
  let text = value === null || value === undefined ? '' : String(value);
  // Excel y otras hojas de cálculo pueden ejecutar celdas que comienzan así.
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

export function toCsv(rows: unknown[][]): string {
  return rows.map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
}
