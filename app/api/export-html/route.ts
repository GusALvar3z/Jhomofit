import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function escapeHtml(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, (character) => {
    switch (character) {
      case '&':
        return '&amp;';
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '"':
        return '&quot;';
      default:
        return '&#39;';
    }
  });
}

// "Lunes - Tren Inferior" -> "lunes" (sin acentos) para emparejar con la rutina guardada.
function normalizeDayName(value: string): string {
  return String(value ?? '')
    .split(/\s+[-–—:]\s+/)[0]
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const clientId = typeof body?.clientId === 'string' ? body.clientId : '';
  const requestedDay = typeof body?.dayName === 'string' ? body.dayName : '';

  const db = getDb();
  const client = clientId
    ? db.clients.find((item) => item.id === clientId)
    : db.clients[0];

  if (!client) {
    return NextResponse.json(
      { error: 'No hay alumnos registrados. Crea un alumno antes de exportar una rutina.' },
      { status: 404 }
    );
  }

  const branding = db.branding;
  const brandName = escapeHtml(branding.brandName || 'JHOMOFIT STUDIO');
  const trainerName = escapeHtml(branding.trainerName || 'Jhoel Moises');
  const clientName = escapeHtml(client.name);
  const primaryColor = /^#[0-9a-fA-F]{6}$/.test(branding.primaryColor)
    ? branding.primaryColor
    : '#FF5722';
  const trainerPhone = String(branding.whatsapp || '').replace(/\D/g, '');
  const currentWeek = Number(client.currentWeek) || 1;
  const totalWeeks = Number(client.totalWeeks) || 12;
  const requestedWeek = Math.round(Number(body?.weekNumber));

  // Prioriza la rutina guardada por el constructor para el día/semana pedidos.
  // Si ese día no tiene bloques, cae a la última semana con datos y, como
  // último recurso, mantiene la selección del catálogo.
  const macrocycle = db.macrocycles.find((item) => item.clientId === client.id) ?? null;
  const savedDays = macrocycle
    ? db.workoutDays.filter(
        (item) => item.macrocycleId === macrocycle.id && Array.isArray(item.blocks) && item.blocks.length > 0
      )
    : [];

  let sessionWeek = Number.isFinite(requestedWeek) && requestedWeek > 0 ? requestedWeek : currentWeek;
  const requestedDayKey = normalizeDayName(requestedDay);

  const pickDayForWeek = (week: number) => {
    const inWeek = savedDays.filter((item) => item.weekNumber === week);
    if (inWeek.length === 0) return null;
    if (requestedDayKey) {
      const match = inWeek.find((item) => normalizeDayName(item.dayName) === requestedDayKey);
      if (match) return match;
    }
    return inWeek[0];
  };

  let selectedDay = pickDayForWeek(sessionWeek);

  if (!selectedDay) {
    const weeksWithData = Array.from(new Set(savedDays.map((item) => item.weekNumber))).sort(
      (a, b) => b - a
    );
    for (const week of weeksWithData) {
      const found = pickDayForWeek(week);
      if (found) {
        selectedDay = found;
        sessionWeek = week;
        break;
      }
    }
  }

  const savedBlocks = selectedDay ? selectedDay.blocks : [];

  const exercises =
    savedBlocks.length > 0
      ? savedBlocks.map((block) => ({
          name: block.exerciseName,
          sets: block.sets,
          reps: block.reps,
          rir: block.rir,
          rest: block.rest,
          load: Number(block.load) || 0,
          type: block.type || 'Estándar',
          notes: block.notes || '',
        }))
      : (() => {
          const basicExercises = db.exercises.filter((exercise) => exercise.category === 'Básicos');
          return (basicExercises.length > 0 ? basicExercises : db.exercises).slice(0, 4).map((exercise, index) => ({
            name: exercise.name,
            sets: index === 0 ? 4 : 3,
            reps: index === 0 ? 8 : 10,
            rir: index === 0 ? 2 : 3,
            rest: index === 0 ? 90 : 60,
            load: 0,
            type: 'Básico',
            notes: '',
          }));
        })();

  const sessionTitle = selectedDay
    ? `${selectedDay.dayName}${selectedDay.focus ? ` · ${selectedDay.focus}` : ''}`
    : requestedDay || 'Sesión de entrenamiento';
  const weekLabel = selectedDay ? sessionWeek : currentWeek;

  let logoData = '';
  try {
    const logoPath = path.join(process.cwd(), 'public', 'logo-jhomofit.png');
    if (fs.existsSync(logoPath)) {
      logoData = `data:image/png;base64,${fs.readFileSync(logoPath).toString('base64')}`;
    }
  } catch {
    logoData = '';
  }

  const exerciseBlocks = exercises
    .map(
      (exercise, index) => `
      <div class="exercise-block" data-name="${escapeHtml(exercise.name)}">
        <div class="exercise-head">
          <div>
            <span class="badge">${escapeHtml(exercise.type)}</span>
            <h4>${index + 1}. ${escapeHtml(exercise.name)}</h4>
          </div>
          <input type="checkbox" onchange="updateProgress()" aria-label="Marcar ${escapeHtml(
            exercise.name
          )} como completado" />
        </div>
        <p class="muted">${[
          exercise.sets > 0 || exercise.reps > 0
            ? `${exercise.sets} series × ${exercise.reps} repeticiones`
            : 'Bloque sin series',
          exercise.rir > 0 ? `RIR ${exercise.rir}` : '',
          exercise.rest > 0 ? `Descanso ${exercise.rest}s` : '',
          exercise.load > 0 ? `Carga sugerida ${exercise.load} kg` : '',
        ]
          .filter(Boolean)
          .join(' · ')}</p>
        ${exercise.notes ? `<p class="muted note">${escapeHtml(exercise.notes)}</p>` : ''}
        <div class="row">
          <input type="number" inputmode="decimal" min="0" step="0.5" placeholder="Peso real (kg)" aria-label="Peso real en ${escapeHtml(
            exercise.name
          )}" />
          ${
            exercise.rest > 0
              ? `<button onclick="startTimer(${exercise.rest})" class="rest-button">Descanso ${exercise.rest}s</button>`
              : ''
          }
        </div>
      </div>`
    )
    .join('');

  const logoMarkup = logoData
    ? `<img src="${logoData}" alt="Logo ${brandName}" class="logo" />`
    : `<div class="logo logo-fallback">JF</div>`;

  const htmlContent = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${brandName} · Rutina de ${clientName}</title>
  <style>
    :root { --brand: ${primaryColor}; }
    * { box-sizing: border-box; }
    body { margin: 0; background: #0F0F12; color: #F4F4F5; font-family: system-ui, -apple-system, sans-serif; }
    .wrap { max-width: 460px; margin: 0 auto; padding: 16px; min-height: 100vh; display: flex; flex-direction: column; }
    header { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding-bottom: 16px; border-bottom: 1px solid #27272A; margin-bottom: 20px; }
    .brand { display: flex; align-items: center; gap: 12px; }
    .logo { width: 42px; height: 42px; border-radius: 12px; object-fit: cover; display: block; }
    .logo-fallback { display: flex; align-items: center; justify-content: center; background: var(--brand); color: #fff; font-weight: 900; font-style: italic; box-shadow: 0 8px 24px color-mix(in srgb, var(--brand) 40%, transparent); }
    h1 { font-size: 15px; margin: 0; }
    .brand small { color: var(--brand); font-weight: 700; }
    .pill { background: #18181B; border: 1px solid #27272A; color: #A1A1AA; padding: 5px 10px; border-radius: 999px; font-size: 11px; font-variant-numeric: tabular-nums; }
    .card { background: #18181B; border: 1px solid #27272A; border-radius: 18px; padding: 16px; margin-bottom: 16px; }
    .card h2 { font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: #A1A1AA; margin: 0 0 4px; }
    .session-title { font-size: 20px; font-weight: 900; margin: 0; }
    .progress-row { display: flex; justify-content: space-between; color: #A1A1AA; font-size: 11px; margin-top: 14px; }
    .progress-track { background: #27272A; height: 8px; border-radius: 999px; overflow: hidden; margin-top: 8px; }
    #progress-bar { background: var(--brand); height: 100%; width: 0; transition: width 0.25s ease; }
    .timer { text-align: center; border-color: color-mix(in srgb, var(--brand) 35%, transparent); }
    .timer p { margin: 0; }
    .timer-label { color: var(--brand); font-size: 10px; text-transform: uppercase; letter-spacing: 0.14em; font-weight: 800; }
    #timer-display { font-size: 40px; font-weight: 900; font-variant-numeric: tabular-nums; margin: 6px 0 12px; }
    .timer-buttons { display: flex; justify-content: center; gap: 8px; flex-wrap: wrap; }
    button { font-family: inherit; cursor: pointer; }
    .timer-buttons button { background: #27272A; color: #E4E4E7; border: 0; border-radius: 10px; padding: 7px 11px; font-size: 11px; font-weight: 700; }
    .timer-buttons .reset { background: rgba(239, 68, 68, 0.15); color: #F87171; }
    .section-title { font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: #A1A1AA; font-weight: 800; margin: 0 0 12px; }
    .exercise-block { background: #18181B; border: 1px solid #27272A; border-radius: 18px; padding: 16px; margin-bottom: 12px; }
    .exercise-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
    .exercise-head h4 { margin: 6px 0 0; font-size: 15px; }
    .badge { background: color-mix(in srgb, var(--brand) 18%, transparent); color: var(--brand); font-size: 10px; font-weight: 800; text-transform: uppercase; padding: 2px 7px; border-radius: 6px; }
    input[type="checkbox"] { width: 22px; height: 22px; accent-color: var(--brand); cursor: pointer; flex: none; }
    .muted { color: #A1A1AA; font-size: 12px; margin: 10px 0; }
    .row { display: flex; gap: 8px; }
    input[type="number"] { flex: 1; min-width: 0; background: #0F0F12; border: 1px solid #3F3F46; color: #fff; border-radius: 12px; padding: 10px 12px; font-size: 13px; }
    input[type="number"]:focus { outline: 2px solid var(--brand); border-color: transparent; }
    .rest-button { background: var(--brand); color: #fff; border: 0; border-radius: 12px; padding: 10px 13px; font-size: 12px; font-weight: 800; flex: none; }
    .footer { position: sticky; bottom: 0; background: rgba(15, 15, 18, 0.94); backdrop-filter: blur(8px); padding: 14px 0 6px; border-top: 1px solid #27272A; margin-top: auto; }
    .send { width: 100%; background: #059669; color: #fff; border: 0; border-radius: 16px; padding: 16px; font-size: 15px; font-weight: 900; }
    .send:active { transform: scale(0.99); }
  </style>
</head>
<body>
  <div class="wrap">
    <header>
      <div class="brand">
        ${logoMarkup}
        <div>
          <h1>${brandName}</h1>
          <small>Atleta: ${clientName}</small>
        </div>
      </div>
      <span class="pill">Semana ${weekLabel}/${totalWeeks}</span>
    </header>

    <section class="card">
      <h2>Sesión activa</h2>
      <p class="session-title">${escapeHtml(sessionTitle)}</p>
      <div class="progress-row">
        <span>Progreso de sesión</span>
        <span id="progress-text" style="color: var(--brand); font-weight: 800;">0 / ${exercises.length} ejercicios</span>
      </div>
      <div class="progress-track"><div id="progress-bar"></div></div>
    </section>

    <section class="card timer">
      <p class="timer-label">Cronómetro de descanso</p>
      <p id="timer-display">00:00</p>
      <div class="timer-buttons">
        <button onclick="startTimer(30)">30s</button>
        <button onclick="startTimer(60)">60s</button>
        <button onclick="startTimer(90)">90s</button>
        <button onclick="stopTimer()" class="reset">Reiniciar</button>
      </div>
    </section>

    <h3 class="section-title">Bloques de ejercicios</h3>
    ${exerciseBlocks}

    <div class="footer">
      <button onclick="sendToWhatsApp()" class="send">Enviar reporte a ${trainerName} por WhatsApp</button>
    </div>
  </div>

  <script>
    var TRAINER_PHONE = ${JSON.stringify(trainerPhone)};
    var TRAINER_NAME = ${JSON.stringify(branding.trainerName || 'Entrenador')};
    var CLIENT_NAME = ${JSON.stringify(client.name)};
    var timerInterval = null;
    var totalSeconds = 0;

    function startTimer(seconds) {
      clearInterval(timerInterval);
      totalSeconds = seconds;
      updateTimerDisplay();
      timerInterval = setInterval(function () {
        totalSeconds -= 1;
        updateTimerDisplay();
        if (totalSeconds <= 0) {
          clearInterval(timerInterval);
          alert('¡Tiempo de descanso finalizado! A por la siguiente serie.');
        }
      }, 1000);
    }

    function stopTimer() {
      clearInterval(timerInterval);
      totalSeconds = 0;
      updateTimerDisplay();
    }

    function updateTimerDisplay() {
      var mins = String(Math.floor(Math.max(totalSeconds, 0) / 60)).padStart(2, '0');
      var secs = String(Math.max(totalSeconds, 0) % 60).padStart(2, '0');
      document.getElementById('timer-display').innerText = mins + ':' + secs;
    }

    function updateProgress() {
      var checkboxes = document.querySelectorAll('input[type="checkbox"]');
      var checked = Array.prototype.filter.call(checkboxes, function (cb) { return cb.checked; }).length;
      document.getElementById('progress-text').innerText = checked + ' / ' + checkboxes.length + ' ejercicios';
      document.getElementById('progress-bar').style.width = (checked / checkboxes.length) * 100 + '%';
    }

    function sendToWhatsApp() {
      var blocks = Array.prototype.map.call(document.querySelectorAll('.exercise-block'), function (block) {
        var weightInput = block.querySelector('input[type="number"]');
        return {
          name: block.getAttribute('data-name'),
          weight: weightInput && weightInput.value ? weightInput.value : '—'
        };
      });

      var dataString = JSON.stringify(blocks);
      var message = '¡Hola ' + TRAINER_NAME + '! Soy ' + CLIENT_NAME + '. He completado mi sesión.\\n\\n' +
        blocks.map(function (ex) { return ex.name + ': ' + ex.weight + 'kg'; }).join('\\n') +
        '\\n\\nTOKEN_DATOS:' + btoa(dataString);

      var phone = TRAINER_PHONE || '';
      window.open('https://wa.me/' + phone + '?text=' + encodeURIComponent(message), '_blank');
    }

    updateTimerDisplay();
  </script>
</body>
</html>`;

  return new NextResponse(htmlContent, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}
