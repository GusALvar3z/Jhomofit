# Especificación Técnica Completa: JHOMOFIT STUDIO

## 1. Visión General
**JHOMOFIT STUDIO** es una plataforma integral de escritorio (Local-First) diseñada para entrenadores personales, enfocada en la gestión de alumnos, antropometría ISAK, nutrición y periodización del entrenamiento.

- **Arquitectura:** Next.js (App Router), TypeScript, SQLite (better-sqlite3).
- **Enfoque:** 100% Local-First. Datos residen en la máquina del usuario (`data/jhomofit_database.db`).
- **Cumplimiento:** Diseñado bajo estándares ISO/IEC 25010 (calidad), 27001 (seguridad), 27701 (privacidad).

---

## 2. Esquema de Base de Datos (SQLite)

### Usuarios (Auth)
- `Users`: `id` (PK), `username` (Unique), `passwordHash` (bcrypt).

### Configuración y Auditoría
- `AuditLogs`: `id` (PK), `timestamp`, `action` (CREATE/UPDATE/DELETE), `entityAffected`, `details`.
- `BrandingConfig`: Configuración White-Label (colores, logo, datos del entrenador).

### Clientes y Gestión
- `Clients`: Ficha personal, anamnesis, metas, banderas de salud, consentimiento (`consent_data`, `consent_photos`).
- `Memberships`: Pagos, sesiones (consumidas/contratadas), adherencia.

### Métricas
- `Anthropometrics`: Mediciones ISAK completas (pliegues, perímetros, diámetros).
- `ProgressPhotos`: Registro cronológico (4 ángulos).

### Entrenamiento y Nutrición
- `ExerciseCatalog`: Biblioteca multimedia (nombre, músculo, estímulo, equipamiento, link).
- `Templates`: Plantillas reutilizables (Workout/Nutrition).
- `WorkoutLogs`: Registro histórico de cargas, series, repeticiones, tonelaje.
- `NutritionPlans`: Fórmulas Mifflin-St Jeor, reparto de macros.

---

## 3. Funciones Clave y Servicios API

### Autenticación (`lib/auth-actions.ts`)
- **`authenticate(credentials)`**: Recibe `username` y `password`, valida contra el hash almacenado en la tabla `Users` usando `bcryptjs`.
- **Ruta API**: `app/api/auth/route.ts` maneja el POST del login.

### Auditoría (`lib/audit.ts`)
- **`logAction(action, entity, details)`**: Función central para registrar cada modificación en la BD dentro de `AuditLogs`.

### Gestor de Plantillas (`app/api/templates/route.ts`)
- **`GET`**: Lista todas las plantillas.
- **`POST`**: Crea nueva plantilla y dispara `logAction` de auditoría automáticamente.

### Antropometría (ISAK)
- Lógica de cálculo (somatotipo, masa grasa, masa muscular) implementada en `lib/isak-calc.ts` (basada en fórmulas de 4 compartimentos).

---

## 4. Módulos de Interfaz (UI)

1.  **Login (`components/LoginForm.tsx`)**: Interfaz segura con manejo de estado, visibilidad de contraseña y animaciones (framer-motion).
2.  **Dashboard del Alumno**: Visualización de estado, banderas de salud y comparadores visuales (histórico peso vs. meta).
3.  **Configuración de Seguridad (`components/SecurityPanel.tsx`)**:
    - Generación de backups.
    - Visualización de logs de auditoría (tabla dinámica).
    - Estado de salud del sistema.
4.  **Gestión de Plantillas (`components/TemplateManager.tsx`)**: CRUD de plantillas maestras para agilizar la creación de planes para nuevos alumnos.

---

## 5. Especificaciones de Cumplimiento ISO

- **Seguridad (ISO/IEC 27001):**
    - Acceso mediante hash seguro (`bcrypt`).
    - Registro inmutable de acciones (`AuditLogs`).
- **Privacidad (ISO/IEC 27701):**
    - Registro explícito de consentimiento (`consent_data`, `consent_photos`).
    - Modo privacidad (difuminado de datos sensibles en pantalla).
- **Calidad (ISO/IEC 25010):**
    - Validación de datos mediante `Zod` en todas las entradas de formularios para evitar errores fisiológicos.
    - Manejo de errores *graceful* (Error Boundaries).

---

## 6. Funcionalidades Avanzadas
- **Reproductor Móvil (.html interactivo):** Generación de archivos autónomos que incluyen:
    - Cronómetro global de sesión.
    - Temporizador de descanso con alerta sonora.
    - Inputs para registrar cargas reales.
    - Generación de JSON/Base64 para importar resultados al sistema central.
- **Resumen Financiero:** KPIs mensuales de ingresos, saldos pendientes y tasa de renovación.
- **Readaptación:** Mapa de molestias musculares con escala de dolor (1-10).

---

## 7. Estado y Trabajo Pendiente (actualizado: 14-dic-2026)

### 7.1 Completado recientemente
- **P0-P3:** SQLite como fuente única, sesión HMAC + middleware, exportación, nutrición, rutinas, dashboards, fotos locales, pagos y renovaciones de membresía.
- **ISAK unificado (`lib/isak-calc.ts`):** Durnin-Womersley + Siri (grasa), Rocha (hueso), Lee et al. 2000 (músculo) y residual por diferencia. Los 4 compartimentos suman el peso corporal.
- **Diámetros históricos:** las evaluaciones antiguas en milímetros se normalizan en el cálculo y se validan rangos anatómicos; no se alteraron los datos guardados.
- **Historial antropométrico (`app/anthropometry/page.tsx`):** tabla con carga/edición, eliminación con confirmación y `DELETE /api/anthropometrics`.
- **Resumen financiero (`app/page.tsx`):** ingresos del mes, cobrado total, por cobrar, vencimientos y pagos recientes.
- **Alertas de renovación (`lib/renewal-alerts.ts`):** cálculo puro de días restantes y estados `vencida`, `hoy`, `por_vencer` (≤7 días), `proxima` (8–15), `al_dia` y `sin_fecha`, con resumen de urgentes.
  - El dashboard muestra un panel rojo con vencidas, vencen hoy y próximas 7 días, y un botón **Renovar** por alumno que abre `/clients/{id}?renew=1`.
  - La ficha del alumno abre su diálogo de renovación existente al detectar el parámetro y lo limpia de la URL para no reabrirlo. No se duplicó el formulario.
  - `tests/renewal-alerts.test.mjs` cubre límites de 7/15 días, fechas inválidas, orden por urgencia, resumen y umbrales personalizados.
- **Recordatorios por WhatsApp (`lib/whatsapp.ts`):** cada alerta ofrece **Recordar**, que abre `wa.me` con un mensaje prellenado.
  - El mensaje incluye nombre, vencimiento y monto de renovación; no contiene datos clínicos ni se envía automáticamente. El usuario revisa y envía desde su propia app.
  - Normaliza móviles peruanos (9 dígitos, `+51`, prefijo `00` o cero inicial) y descarta teléfonos fijos o inválidos, en cuyo caso el botón no aparece.
  - `tests/whatsapp.test.mjs` cubre normalización, redacción para vencida/hoy/futura/sin fecha, omisión de montos en cero, marca opcional y codificación del enlace.
- **Vista de membresías (`app/memberships/page.tsx`):** lista dedicada con búsqueda por nombre o dígitos del teléfono, filtros con contador (`Todas`, `Vencidas`, `Hoy`, `Próximos 7 días`, `Próximos 15 días`, `Al día`, `Sin fecha`) y acciones **Recordar**/**Renovar** por alumno.
  - `lib/membership-view.ts` centraliza la búsqueda sin acentos, los filtros y los conteos. `proximos7` y `proximos15` incluyen el vencimiento de hoy, por lo que los filtros se solapan a propósito.
  - `components/RenewalStatusBadge.tsx` unifica etiquetas y colores entre el dashboard y la lista; teléfonos e importes respetan el modo privacidad.
  - El enlace **Membresías** se agregó a la navegación lateral de `components/Sidebar.tsx`.
  - `tests/membership-view.test.mjs` cubre acentos, búsqueda por teléfono, límites 7/15, solapamientos, combinación con búsqueda y no mutación.
- **Vista de pagos (`app/payments/page.tsx`):** historial dedicado con búsqueda por alumno, concepto o teléfono, filtros por mes, método y moneda, totales separados por moneda y exportación CSV de solo las filas visibles.
  - `lib/payment-view.ts` centraliza la búsqueda sin acentos, los filtros, el orden descendente y los totales. Nunca suma monedas distintas: PEN y USD se muestran por separado.
  - Reutiliza `components/QuickPaymentDialog.tsx` para registrar cobros sin duplicar el formulario y `lib/csv.ts` para el CSV con BOM y protección contra fórmulas.
  - El enlace **Pagos** se agregó a `components/Sidebar.tsx` y el dashboard enlaza **Ver historial** desde “Pagos recientes”.
  - `tests/payment-view.test.mjs` cubre búsqueda, filtros, orden, totales por moneda, redondeo de centavos y opciones de mes/método/moneda.
  - **Cierre de caja mensual:** toma el mes seleccionado en el historial; con `Todos los meses` usa el mes actual y lo indica. Sus totales ignoran búsqueda, método y moneda del historial, agrupan ingresos por moneda y método y comparan cada moneda con el mes anterior (`actual - anterior`, porcentaje con un decimal y `null` si la base anterior es cero).
  - **Imprimir cierre** invoca `window.print()`; las reglas `@media print` de `app/globals.css` dejan visible únicamente `#payment-closing` y convierten el panel a colores claros. **Exportar resumen** genera otro CSV con BOM, totales, detalle por método y comparativo, sin modificar datos.
  - Las pruebas del cierre cubren cruce de año, agrupación por moneda/método, deltas negativos, base anterior cero, meses vacíos, mes inválido y no mutación.
- **Responsive y accesibilidad básica:** drawer móvil en `components/Sidebar.tsx`, ajustes en `components/AppShell.tsx`, desbordes corregidos y etiquetas ARIA en formularios revisados.
- **Suite automatizada de humo (`tests/`):** 97 pruebas reutilizables con el runner nativo de Node.js.
  - Cobertura funcional: login y 401 sin sesión; CRUD de alumnos; crear/actualizar/eliminar antropometrías; ISAK y casos límite; pagos; renovaciones; fotos JPG/PNG/WebP, límite de 8 MB y *path traversal*; backup/restore con y sin `Payments`; `integrity_check` y `foreign_key_check`; `Escape` y ciclo de foco con `Tab`/`Shift+Tab` en diálogos.
  - `tests/helpers/isolated-server.mjs` crea una copia consistente de la BD (incluido WAL), inicia Next.js en `.test-tmp/` y elimina la copia, fotos y respaldos temporales al finalizar. La BD real no se usa como destino de escritura.
  - Comandos: `npm test` (suite completa) y `npm run test:smoke` (solo API). Requieren una versión de Node.js con *type stripping* para TypeScript; validado con Node.js 24.
- **E2E de navegador con Playwright (`tests/e2e/`):** 13 flujos reales sobre una copia aislada de la BD y `next dev` en `.test-tmp/`.
  - Cubre redirección sin sesión, credenciales inválidas, login real, alta de alumno con consentimiento y bloqueo sin él, cierre con `Escape` con retorno de foco, pago rápido, descarga CSV con BOM y datos del pago, modo privacidad persistente tras recargar, descarga del respaldo ZIP, filtros y búsqueda de la vista de membresías, historial de pagos con filtros por mes/método/moneda y CSV de lo visible, cierre mensual con cambio de mes, independencia de los filtros, CSV de resumen y llamada/estilo de impresión, y renovación desde la alerta del dashboard, incluido el enlace de WhatsApp prellenado.
  - `playwright.config.ts` ejecuta con `workers: 1` y un `webServer` propio (`tests/e2e/server.mjs`) que reutiliza `startIsolatedServer` con puerto fijo. Comando: `npm run test:e2e` (requiere `npx playwright install chromium`; `E2E_CHANNEL=chrome` permite usar el Chrome del sistema sin descargar el navegador).
  - Verificación del 15-dic-2026: **13/13 flujos aprobados** con Chromium 160. El login espera la cookie de sesión y navega explícitamente para tolerar la hidratación y las compilaciones lentas de `next dev`. Las capturas y trazas de fallo quedan en `.test-tmp/playwright-results` (ignorado) y pueden contener datos de la copia aislada.
- **Accesibilidad de diálogos y contraste:** `lib/use-modal-accessibility.ts` y `lib/modal-accessibility.ts` centralizan foco inicial, *focus trap*, cierre con `Escape`, bloqueo de scroll y retorno del foco. Se aplicó a registro/edición de alumno, renovación, plantillas y menú móvil, con `role="dialog"`, `aria-modal` y nombres accesibles.
  - Textos pequeños actualizados de `text-zinc-500` a `text-zinc-400`; contraste calculado entre **5.81:1 y 7.47:1** sobre los fondos oscuros usados (supera WCAG AA 4.5:1).
  - Checkbox "Marcar membresía como pagada" ampliado a **24x24 px**, con label completo clicable.
  - Verificación del 15-dic-2026: **97/97 pruebas de API/unitarias y 13/13 flujos E2E aprobados**, `npx tsc --noEmit` y `npm run lint` sin errores, y `npm run build` correcto.
- **Respaldo completo SQLite + fotos:** `GET /api/backup?format=zip` genera un ZIP con `jhomofit.db` y `photos/<alumno>/<archivo>` usando `fflate` 0.8.4 (MIT). La descarga `.db` tradicional se conserva.
  - `POST /api/restore` acepta `.db` y `.zip`; en ZIP prepara las fotos en *staging*, conserva las anteriores en `data/backups/photos-pre-restore-*` y revierte el intercambio si la transacción SQLite falla.
  - Seguridad: filtrado antes de descomprimir, límites de 250 MB por ZIP/300 MB descomprimido/2000 entradas/8 MB por foto, bloqueo de *zip slip* y rutas Windows, archivos extra o duplicados, validación SQLite y comprobación de firma/extensión JPG/PNG/WebP.
  - `components/SecurityPanel.tsx` permite elegir “Respaldo completo (.zip)” o “Solo base (.db)” y muestra fotos recuperadas y ubicación de la copia anterior. Las pruebas cubren ida y vuelta, archivos maliciosos y rollback por claves foráneas rotas.
- **Actualización de seguridad de dependencias:** Next.js actualizado de 15.1.6 a **15.5.29** (Maintenance LTS), `sharp` a 0.35.6 y PostCSS anidado a 8.5.32 mediante `overrides` en `package.json`; no se migró a Next 16 ni se usó `audit fix --force`.
  - `next.config.js` define `outputFileTracingRoot` para evitar que Next seleccione por error el lockfile del directorio superior.
  - Regresión: **37/37 pruebas**, `npx tsc --noEmit`, build de 33 páginas y `npm audit --omit=dev` con **0 vulnerabilidades**.
- **Privacidad, consentimiento y portabilidad:** alta/edición con consentimiento obligatorio de datos y opcional de fotos; `date_accepted` lo genera el servidor. `POST /api/progress-photos` responde 403 sin consentimiento fotográfico y revocar datos deshabilita nuevas fotos.
  - `components/PrivacyMode.tsx` añade un interruptor persistente que empieza protegido durante la hidratación, reemplaza montos/teléfonos por `••••••` en el DOM y difumina avatares/fotos con texto alternativo accesible.
  - `GET /api/clients/export?clientId=...` descarga el expediente JSON completo: datos personales, antropometría, nutrición, entrenamiento, membresías, pagos, molestias y fotos en Base64. La eliminación del alumno continúa borrando registros y fotos físicas.
- **Mapa de molestias y readaptación:** nueva tabla `DiscomfortReports`, índices y `app/api/discomfort/route.ts` con validación de zona, fecha y escala entera 1–10. `components/DiscomfortPanel.tsx` permite registrar/eliminar reportes y clasifica alertas baja/moderada/alta sin presentar diagnósticos médicos. La tabla se incluye en backups como opcional para mantener compatibilidad con respaldos anteriores.
- **ESLint CLI configurado:** `eslint.config.mjs` usa `FlatCompat`, `next/core-web-vitals` y `next/typescript` con ESLint 9.39.2 y `eslint-config-next` 15.5.29. `npm run lint` ejecuta `eslint .` sin asistentes y termina sin errores ni advertencias. La regla `no-explicit-any` quedó desactivada para el código heredado; TypeScript continúa en modo `strict` y los tipos deben endurecerse gradualmente.
- **Migración del JSON heredado idempotente (`lib/legacy-migration.ts`):** el arranque revisa primero con lecturas si queda algo por migrar y solo abre una transacción `IMMEDIATE` cuando hay diferencias reales; antes reescribía `BrandingConfig` en cada importación del módulo, por lo que varios workers de `next build` competían por el bloqueo y uno fallaba con `SQLITE_BUSY` (`database is locked`).
  - La conexión se abre con `timeout: 10_000` y aplica `busy_timeout = 10000` antes de `journal_mode = WAL` para serializar arranques concurrentes.
  - `tests/legacy-migration.test.mjs` cubre 5 casos: base ya migrada sin cambios, no escritura mientras otra conexión retiene `BEGIN IMMEDIATE`, branding migrado una sola vez, inserción de ejercicios sin duplicados y respeto a un nombre de marca personalizado.
  - Verificación del 14-dic-2026: 3 builds consecutivos sin el aviso y sin cambios en `jhomofit_database.db` ni en su WAL.
- **Módulo financiero completo:** `components/FinancialChart.tsx` muestra los últimos 6 meses en PEN con alternativa accesible y valores ocultos en ejes/tooltip durante el modo privacidad; `lib/finance.ts` calcula series incluso al cambiar de año.
  - `components/QuickPaymentDialog.tsx` registra pagos desde el dashboard con alumno, fecha, concepto, método y marcado de membresía, reutilizando foco accesible y `POST /api/payments`.
  - `GET /api/payments/export?month=YYYY-MM` descarga CSV mensual con UTF-8 BOM, CRLF, celdas escapadas y neutralización de CSV injection. Incluye alumno, montos, concepto, método, periodo, notas e identificadores.

### 7.2 Pendiente prioritario
1. **Revisión manual final de accesibilidad.**
   - Realizar un recorrido visual completo con teclado en el navegador y una prueba con lector de pantalla (NVDA/JAWS) para validar anuncios, orden de lectura y foco en flujos reales. La lógica de teclado de los diálogos ya tiene pruebas unitarias y E2E, pero no sustituyen la validación con lector de pantalla.

### 7.3 Mejoras opcionales y notas
- **ISAK:** calcular residual con Würch solo si se agregan diámetros de tórax (biacromial, bi-iliocristal, ancho y profundidad torácica). Actualmente el residual es por diferencia.
- **Datos históricos:** normalizar en BD los diámetros en mm de 2026-01-10/15 y 2026-03-01 únicamente con aprobación del usuario; por ahora se corrigen en cálculo.
- **Datos por completar:** Estevan sin antropometrías; `Payments = 0`; membresías con `renewalDate` 2026-11-30 vencida al 15-dic-2026 (renovar cuando corresponda).
- **Consentimientos históricos:** los alumnos que conserven `consent_data = 0` o `consent_photos = 0` deben revisar y actualizar esos campos desde la edición de su ficha para habilitar nuevos reportes de salud o fotografías. No se otorgaron consentimientos automáticamente.
- **WhatsApp:** los recordatorios solo abren `wa.me` con el mensaje prellenado desde el navegador; el servidor no envía mensajes ni usa la API de WhatsApp Business. Un envío automático requeriría consentimiento explícito, número verificado y evaluación de costos.
- **Exportación CSV:** la vista de pagos genera en el navegador un CSV con las filas visibles y otro con el resumen del cierre mensual; el enlace del dashboard sigue usando `/api/payments/export?month=YYYY-MM` para el mes completo. Ninguna de las tres exportaciones modifica datos.
