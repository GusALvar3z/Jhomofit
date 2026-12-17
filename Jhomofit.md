Quiero que construyas **JHOMOFIT STUDIO**, una plataforma integral de escritorio (100% Local-First) para entrenamiento personal, preparación física multidisciplinar, evaluación antropométrica ISAK y nutrición deportiva para la marca **Jhomofit** (del entrenador Jhoel Moises).

### 0. DIRECTORIO DE TRABAJO Y DETECCIÓN AUTOMÁTICA DEL LOGO
1. **Ruta obligatoria del proyecto:** Navega inmediatamente a `"C:\Users\user\Documents\Jhomofit proyect"` (usa siempre comillas dobles en los comandos shell por el espacio en el nombre de la carpeta) y desarrolla absolutamente todo el proyecto dentro de este directorio.
2. **Detección del Logo:** Antes de inicializar el proyecto, inspecciona la carpeta `"C:\Users\user\Documents\Jhomofit proyect"`. Si encuentras cualquier archivo de imagen (`.png`, `.jpg`, `.jpeg` o `.webp`), resguárdalo temporalmente, inicializa el proyecto y luego cópialo a `public/logo-jhomofit.png` para usarlo como logo oficial en toda la plataforma.

Activa y aplica tus skills instalados:
- Usa **Taste Skill (Emil Kowalski)** e **Impeccable (Paul Bakaus)** para diseñar una UI/UX de nivel SaaS prémium (inspirada en Trainer Studio, Stenfit y Linear), con micro-interacciones fluidas, modo oscuro/claro, estética limpia y jerarquía visual impecable.
- Usa las capacidades de arquitectura y base de datos de **ECC** para estructurar un código modular, tipado y libre de errores.
- Usa **agent-browser** al finalizar para levantar el servidor local, navegar por las vistas, probar formularios y verificar que no existan errores en consola.

---

### 1. STACK TECNOLÓGICO (100% LOCAL EN LAPTOP)
- **Framework:** Next.js (App Router) con TypeScript o React + Vite + API local.
- **Base de Datos Local:** **SQLite** (`jhomofit_database.db`) gestionada con **Prisma ORM** o **better-sqlite3** (cero dependencia de servidores externos; todo persiste localmente en la carpeta del proyecto).
- **Estilos y UI:** Tailwind CSS, componentes estilo shadcn/ui, **Lucide Icons**, **Framer Motion** (transiciones suaves) y **Recharts** (gráficos avanzados de evolución, tonelaje y antropometría).
- **Ejecución Fácil en 1 Clic:** Crea un archivo ejecutable `iniciar_jhomofit.bat` en `"C:\Users\user\Documents\Jhomofit proyect"` que levante el servidor local y abra automáticamente `http://localhost:3000` en el navegador predeterminado.

---

### 2. IDENTIDAD VISUAL Y MARCA (JHOMOFIT)
- **Paleta de Colores Oficial (extraída del logo):**
  - **Color Primario (Naranja Jhomofit):** `#FF5722` / `#FA541C` (para botones principales, barras de progreso, acentos activos, badges e íconos destacados).
  - **Color de Contraste:** Blanco puro `#FFFFFF` y Negro Carbón `#0F0F12` (para el modo oscuro deportivo prémium).
- **Integración del Logo ("JF"):**
  1. Usa `public/logo-jhomofit.png` en el Sidebar, en el Favicon, en la cabecera de la Vista Móvil del Alumno y en el membrete del Reporte PDF Mensual.
  2. Crea además un componente vectorial `<JhomofitLogo />` en SVG (fondo cuadrado redondeado naranja `#FF5722` con el monograma deportivo "JF" en blanco, bold itálico con corte atlético) como fallback automático.
  3. En la pantalla de **"Configuración de Marca (White-Label)"**, incluye un cargador de imagen (Drag & Drop) que convierta el logo a Base64 y lo guarde en SQLite, para que quede incrustado automáticamente dentro de los archivos `.html` interactivos exportables por WhatsApp y en los reportes PDF.

---

### 3. ESQUEMA COMPLETO DE BASE DE DATOS (SQLite)
Diseña e implementa las siguientes tablas relacionales:
1. **`BrandingConfig` (White-Label):** Nombre de marca ("Jhomofit"), subdominio/slug ("jhomofitapp"), nombre del entrenador ("Jhoel Moises"), logo (ruta y Base64), colores primarios/secundarios y teléfono de WhatsApp.
2. **`Clients` (Alumnos y Anamnesis Clínica):** Datos personales, foto de perfil, fecha de nacimiento, género, teléfono, objetivo principal (Fuerza, Hipertrofia, Pérdida de peso, Running, Recuperación de lesiones, Preparación física para Fútbol/Deportes), nivel de actividad, **Banderas de Salud** (enfermedades previas, lesiones como condropatía rotuliana, cirugías previas, medicación y suplementación actual).
3. **`Memberships` (Pagos y Suscripciones):** Modalidad, tarifa, moneda (PEN / USD), fecha de inicio, duración en semanas (ej. 12 o 16 semanas), fecha de renovación, sesiones contratadas en el bono vs. sesiones consumidas (ej. `35 / 48`), estado de pago (Pagado, Pendiente, Por vencer) y cálculo automático de adherencia acumulada (%).
4. **`Anthropometrics` (Evaluación Antropométrica y Composición Corporal):**
   - **Básicos:** Fecha de medición, peso actual (kg), meta de peso (kg), talla (cm).
   - **Pliegues Cutáneos (mm):** Tricipital, Bicipital, Subescapular, Supraespinal/Suprailiaco, Abdominal, Muslo anterior, Pantorrilla medial, Pecho/Axilar.
   - **Perímetros Corporales (cm):** Cuello, Pecho/Tórax, Brazo relajado (izq/der), Brazo flexionado/contraído (izq/der), Cintura mínima, Abdomen bajo, Cadera/Glúteos, Muslo medio (izq/der), Pantorrilla (izq/der), Muñeca (Carpo).
   - **Diámetros Óseos (mm):** Biepicondilar de húmero, Biepicondilar de fémur, Biestiloideo (muñeca).
   - **Métricas Calculadas Automáticamente:** IMC, Índice Cintura-Cadera (ICC), Suma de 2, 4 y 6 pliegues, Área Muscular de Brazo ($\text{mm}^2$), Área Adiposa de Brazo ($\text{mm}^2$), Densidad Corporal (Siri), % y kg de **Masa Grasa**, **Masa Muscular**, **Masa Ósea** y **Masa Residual** (4 compartimentos), más **Somatotipo (Endomorfia, Mesomorfia, Ectomorfia)**.
5. **`ProgressPhotos` (Antes y Ahora):** Registro por fecha con soporte para 4 ángulos fotográficos locales: **Frente, Espalda, Perfil Derecho y Perfil Izquierdo**.
6. **`ExerciseCatalog` (Biblioteca Multimedia):** Nombre, grupo muscular primario y secundario, articulación dominante (Tren Inferior Tobillo, Rodilla, Cadera, Empuje/Tracción Tren Superior, Core), categoría/estímulo (**Básicos, Balísticos/Potencia, Pliométricos, Auxiliares, Máquinas, Deporte específico/Fútbol, Readaptación**), equipamiento, URL de video demostrativo/GIF, ilustración anatómica e instrucciones técnicas por defecto.
7. **`Macrocycles` & `WorkoutDays` (Periodización de hasta 16 semanas):**
   - Programación por semanas (Semana 1 a 16) asignando el objetivo de cada semana (Hipertrofia, Fuerza, Potencia, Deload/Descarga, Transición).
   - Organización semanal por días (`L, M, X, J, V, S, D`).
   - **Sistema de 6 Elementos de Bloque (estilo Trainer Studio):** Cada día permite insertar:
     1. *Ejercicio Estándar* (Series, Repeticiones, Carga sugerida en kg, RIR/RPE, Tempo, Descanso en segundos y notas del entrenador).
     2. *Circuito / Superserie* (Secuencia agrupada de ejercicios en orden).
     3. *Tarea / Hábito* (Instrucciones o actividades diarias para marcar completado).
     4. *Formulario / Check-in* (Cuestionario de sueño, fatiga, energía, estrés y digestión).
     5. *Métrica puntual* (Solicitud de peso o medida en ese día).
     6. *Recordatorio de WhatsApp* (Botón directo con mensaje pre-armado a `wa.me`).
8. **`WorkoutLogs` (Registro de Cargas y Volumen):** Historial de sesiones cumplidas, repeticiones reales, carga real levantada (kg) por serie, cálculo automático del **Tonelaje / Volumen Total** ($\text{Series} \times \text{Repeticiones} \times \text{Carga}$) e intensidad media (%).
9. **`NutritionPlans` (Módulo Nutricional Mifflin-St Jeor):** Cálculo automático de TMB/Calorías base según fórmula de Mifflin-St Jeor, factor de actividad física, porcentaje de ajuste por objetivo (déficit/superávit), meta calórica final, comparador de **Reparto de Macros Sugerido vs. Ajuste Manual del Entrenador** (Proteínas, Carbohidratos y Grasas en gramos y kcal) y pautas de menú/hidratación.

---

### 4. MÓDULOS DE INTERFAZ Y FUNCIONALIDADES CLAVE

#### MÓDULO 1: Dashboard Ejecutivo del Alumno (Inspirado en Clarity Trainer / Stenfit)
Al abrir el perfil de un alumno, mostrar un panel de control de un vistazo con:
- **Tarjeta de Estado y Banderas de Salud:** Foto, objetivo, semana actual (ej. *Semana 11 de 12*), barra de progreso, contador de sesiones del bono (`35 / 48`), alerta de próximo pago y recuadro de alertas médicas/lesiones antes de entrenar.
- **Comparador Visual "Medidas: Inicio vs. Hoy":** Silueta corporal central rodeada por una tabla comparativa de todos los perímetros (Cuello, Pecho, Bíceps, Cintura, Cadera, Muslo, Pantorrilla) mostrando el valor inicial, el valor actual y la diferencia exacta con indicadores visuales ($\blacktriangledown -8.5\text{ cm}$ en verde si bajó cintura, $\blacktriangle +2.1\text{ cm}$ si ganó masa muscular).
- **Predictor Inteligente de Meta de Peso:** Gráfico de escalera porcentual hacia la meta (ej. *46% de tu meta*), curva histórica de peso real vs. línea de meta, cálculo automático del **Ritmo actual** ($\text{kg/semana}$), **Ritmo necesario** para llegar a tiempo y **Fecha estimada de llegada a la meta**.
- **Gráficas de Fuerza por Ejercicio Básico:** Gráficos de barras evolutivos semana a semana para los ejercicios principales (*Sentadilla con Barra, Hip Thrust, Prensa de Piernas, Peso Muerto Rumano, Press de Banca*).

#### MÓDULO 2: Constructor de Rutinas y Periodización Automática
- Interfaz ágil con selector de días (`L, M, X, J, V, S, D`), buscador instantáneo de ejercicios con filtros por músculo y estímulo (Básicos, Balísticos, Fútbol, etc.), favoritos ($\star$) y botón `+ Añadir Elemento al Bloque`.
- Pestaña de **Control de Periodización Semanal**: Tabla y gráficos de área/barras combinados que calculan 100% automático el **Volumen Total (kg)** y la **Intensidad (%)** desde la Semana 1 hasta la Semana 16.

#### MÓDULO 3: Modo "Vista Móvil del Alumno" + Exportador Interactivo para WhatsApp (Solución Local-First)
1. **Generador de Web-App Portátil para Celular (`.html` interactivo de 1 clic):**
   - Un botón `"Exportar Rutina Interactiva para Celular (WhatsApp)"` que descargue la rutina semanal del alumno en un archivo `.html` autónomo con diseño oscuro prémium (estilo reproductor en vivo) y el logo de Jhomofit incrustado:
   - Incluye barra superior de progreso por pasos (segmentos verdes), cronómetro global de la sesión, ilustración/video del ejercicio, serie por serie, **temporizador de descanso interactivo con cuenta regresiva y alerta sonora** (ej. `35s`), inputs para que el alumno anote el peso real levantado y botón al finalizar que envía el resumen de cargas directo al WhatsApp de Jhoel (incluyendo un código JSON/Base64 que Jhoel puede importar en un clic en su laptop para actualizar toda la base de datos automáticamente).
2. **Generador de "Documento Mensual de Resultados" (PDF / Vista de Impresión):**
   - Un botón que genere el reporte ejecutivo mensual con el logo de **Jhomofit**, la comparativa fotográfica de los 4 ángulos (*Antes y Ahora*), la silueta con diferencias de medidas y las gráficas de ganancia de fuerza, listo para enviar al cliente.

---

### 5. DATOS SEMILLA (SEEDING OBLIGATORIO)
Crea un script de inicialización (`seed`) que pueble automáticamente la base de datos con:
1. Un catálogo inicial de **al menos 60 ejercicios completos en español** bien estructurados (Sentadilla con Barra, Prensa de Piernas, Sentadilla Goblet, Hip Thrust con Barra, Peso Muerto Rumano, Puente de Glúteos, Sentadilla Búlgara, Press de Hombro con Mancuernas, Press de Banca, ejercicios pliométricos y balísticos de fútbol, etc.) con sus grupos musculares, instrucciones técnicas e ilustraciones/videos demostrativos.
2. **2 Alumnos de demostración completos** (*"Jhoel Moises"* y *"Valentina Ríos"*) con 8 semanas de historial de entrenamientos, registros de peso, antropometría completa, fotos de referencia y pagos para que todos los gráficos y dashboards se vean llenos y funcionales desde el primer segundo.

---

### 6. PLAN DE EJECUCIÓN PASO A PASO
Procede en este orden dentro de `"C:\Users\user\Documents\Jhomofit proyect"`:
1. Verifica el directorio, resguarda el archivo de imagen del logo si ya está presente, inicializa el proyecto e instala las dependencias.
2. Configura SQLite con el esquema completo y ejecuta el script de *Seeding*.
3. Construye el Layout principal White-Label de **Jhomofit** (con su logo y color `#FF5722`), Dashboard General de Clientes, Alertas de Pagos y Calendario.
4. Construye el **Dashboard del Alumno (Anamnesis + Medidas con Silueta + Predictor de Meta + Fotos Antes/Ahora + Gráficas de Fuerza)**.
5. Construye el **Módulo de Antropometría de 4 Compartimentos** y la **Calculadora Nutricional Mifflin-St Jeor**.
6. Construye el **Constructor de Rutinas por Bloques**, la **Vista de Periodización de 16 Semanas** y el **Reproductor Móvil / Exportador `.html` para WhatsApp**.
7. Crea el archivo `iniciar_jhomofit.bat` y verifica toda la aplicación abriéndola con `agent-browser`.
### 7. CUMPLIMIENTO DE ESTÁNDARES ISO PARA SAAS (CALIDAD, SEGURIDAD Y PRIVACIDAD)
Implementa controles técnicos reales en la arquitectura de **JHOMOFIT STUDIO** (`"C:\Users\user\Documents\Jhomofit proyect"`) para cumplir con las normas internacionales **ISO/IEC 25010**, **ISO/IEC 27001**, **ISO/IEC 27701 / 27018** e **ISO 9241-110**:

1. **Seguridad de la Información y Trazabilidad (ISO/IEC 27001):**
   - **Control de Acceso y Bloqueo de Sesión:** Pantalla de inicio de sesión segura para el entrenador (Jhoel Moises) con contraseña cifrada mediante `bcrypt` o `argon2`, cierre automático por inactividad configurable (ej. 15 min) y PIN rápido de desbloqueo.
   - **Tabla de Auditoría Inmutable (`AuditLogs`):** Registra automáticamente quién, cuándo y qué modificó en registros críticos (creación/edición de alumnos, cambios en pagos, modificaciones de planes clínicos o eliminación de evaluaciones), guardando `timestamp`, `acción`, `entidad_afectada` y `detalle_cambio`.
   - **Integridad y Respaldos Automáticos (Disaster Recovery):** Módulo de **Copia de Seguridad (Backup & Restore)** con verificación de integridad por hash **SHA-256** que genera respaldos comprimidos (`.zip` / `.db.bak`) de `jhomofit_database.db` y la carpeta de fotos de progreso con un clic o de forma automática al cerrar/iniciar el día.

2. **Privacidad de Datos Clínicos y Fotografías (ISO/IEC 27701 e ISO/IEC 27018):**
   - **Consentimiento Informado Digital (Opt-in):** Cada ficha de alumno debe incluir un registro de consentimiento explícito para el tratamiento de datos antropométricos, historial médico/lesiones y almacenamiento de fotografías de progreso (`consentimiento_datos`, `consentimiento_fotos`, `fecha_aceptacion`).
   - **Modo Privacidad en Pantalla ("Blur / Ocultar Sensibles"):** Un interruptor rápido en la barra superior (`Modo Consulta / Privacidad`) que difumina montos de pagos, teléfonos y fotos de progreso cuando Jhoel esté mostrando su pantalla frente a otro cliente en el gimnasio.
   - **Derecho al Olvido y Portabilidad:** Botón `"Exportar Expediente Completo del Alumno (JSON/PDF)"` y opción de `"Anonimizar / Eliminar Permanentemente"` que borre de forma segura tanto los registros SQLite como los archivos físicos de fotos del disco.

3. **Calidad de Software y Fiabilidad (ISO/IEC 25010):**
   - **Validación Estricta de Datos (Zero-Crash):** Usa **Zod** en todos los formularios (antropometría, nutrición, rutinas y pagos) para impedir valores fisiológicamente imposibles (ej. pliegues negativos, talla de 0 cm, fechas invertidas) con mensajes claros en español.
   - **Manejo Graceful de Errores y Estados Vacíos:** Implementa *Error Boundaries* globales para que ningún fallo aislado bloquee la app, además de estados vacíos (*Empty States*) guiados cuando un alumno aún no tenga evaluaciones o fotos.
   - **Rendimiento Local (< 100 ms):** Indexación en SQLite sobre `client_id`, `fecha_evaluacion` y `estado_membresia` para que la búsqueda y carga de gráficos sea instantánea incluso con más de 500 clientes.

4. **Ergonomía de Interfaz y Accesibilidad (ISO 9241-110 / WCAG 2.1 AA):**
   - **Contraste y Legibilidad:** Asegura contraste accesible entre el naranja corporativo `#FF5722`, textos blancos/oscuros y estados semánticos (verde éxito, ámbar alerta, rojo bandera médica).
   - **Previsibilidad y Deshacer (`Undo`):** Confirmación explícita antes de borrar rutinas o evaluaciones, y notificaciones *Toast* claras tras cada guardado en la base de datos.
   - **Centro de Cumplimiento y Estado del Sistema:** Añade una pestaña en Configuración llamada **"Seguridad, Respaldos y Normativa ISO"** donde Jhoel pueda ver el estado de salud de la base de datos, descargar backups verificados, revisar el historial de auditoría (`AuditLogs`) y consultar la guía rápida de cumplimiento.
### 8. FUNCIONALIDADES AVANZADAS DE ALTO VALOR (PROGRESIÓN, PLANTILLAS Y FINANZAS)
1. **Gestor de Plantillas Reutilizables:** Permite guardar cualquier rutina semanal o plan nutricional como "Plantilla Maestra" y clonarlo hacia otro cliente en 1 clic.
2. **Calculadora Visual de Discos (Barbell Loader) y Zonas Cardíacas:** En la vista móvil del alumno, muestra un esquema visual de los discos por lado para alcanzar el peso programado (barra de 20 kg), y calcula las 5 zonas de frecuencia cardíaca (Fórmula de Tanaka) para clientes de running o deportes.
3. **Mapa de Molestias y Readaptación:** En el formulario de check-in, permite seleccionar zonas musculares/articulares con escala de dolor (1-10) generando alertas preventivas en el perfil del entrenador.
4. **Sugerencia Automática de Sobrecarga Progresiva:** Si el cliente cumple el tope de repeticiones con RPE <= 7, muestra una insignia verde sugiriendo incrementar carga (+2.5 kg) en la siguiente semana.
5. **Resumen Financiero de Jhomofit:** Vista con KPIs mensuales (ingresos cobrados, saldo por cobrar, tasa de renovación) y botón para exportar el reporte financiero mensual en CSV.