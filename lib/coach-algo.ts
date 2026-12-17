export function getCoachingSuggestion(logs: any[], exerciseName: string) {
  const exerciseLogs = logs.filter(l => l.exerciseName === exerciseName).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  if (exerciseLogs.length < 2) return "Datos insuficientes para sugerencia.";

  const latest = exerciseLogs[0];

  // Algoritmo: Si RPE fue bajo y volumen aumentó, subir carga
  if (latest.rpe < 8) {
    return `Sugerencia: Aumentar +2.5kg en ${exerciseName} para la próxima sesión (RPE anterior: ${latest.rpe})`;
  }
  if (latest.rpe > 9) {
    return `Sugerencia: Mantener carga o reducir ligeramente en ${exerciseName} (RPE anterior: ${latest.rpe})`;
  }
  return "Sugerencia: Mantener carga actual.";
}
