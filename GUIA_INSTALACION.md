# Guía de instalación — JHOMOFIT STUDIO (Docker)

Esta guía es para instalar y usar **JHOMOFIT STUDIO** en una laptop o PC con Windows, sin instalar Node.js ni configurar nada técnico.

Todo corre dentro de un contenedor Docker: la aplicación, la base de datos SQLite y las fotos de progreso quedan en tu propio equipo. **No se sube nada a internet.**

---

## 1. Requisitos

| Qué | Detalle |
|---|---|
| Sistema | Windows 10 u 11, 64 bits |
| RAM | 8 GB recomendado (mínimo 4 GB) |
| Disco | ~3 GB libres para Docker + ~1 GB para la app |
| Software | Docker Desktop (gratis) |
| Navegador | Chrome, Edge o Firefox actualizado |

> Si el equipo es muy antiguo o tiene menos de 4 GB de RAM, avísale a Jhoel antes de empezar.

---

## 2. Instalar Docker Desktop (una sola vez)

1. Descarga Docker Desktop desde **https://www.docker.com/products/docker-desktop/**
2. Ejecuta el instalador **como administrador** (clic derecho → *Ejecutar como administrador*) y deja las opciones por defecto (usa WSL 2).
3. **Reinicia la PC** cuando lo pida.
4. Abre **Docker Desktop** y espera hasta que abajo a la izquierda diga **“Engine running”** (motor en ejecución).

> Si Windows pide activar la virtualización o *Virtual Machine Platform*, acepta. Docker no arranca sin eso.
> Si Windows bloquea instaladores como Git o Docker con *“La aplicación que intenta instalar no es una aplicación comprobada por Microsoft”*, ve a **Configuración → Aplicaciones → Aplicaciones y características → Elige de dónde quieres obtener aplicaciones** y cámbialo a **Cualquier lugar**.
> Si Docker se queda en *“WSL needs updating”* o falla `wsl --update` con error `0x8024001e`, abre PowerShell como administrador y ejecuta:
> `wsl --update --web-download` y luego `wsl --set-default-version 2`.
> Docker Desktop debe estar abierto **cada vez** que quieras usar la app.

---

## 3. Copiar la carpeta del proyecto

1. Descomprime la carpeta `Jhomofit proyect` en un lugar fijo, por ejemplo:
   `C:\Jhomofit`
2. Evita dejarla dentro de `Descargas` o en OneDrive (OneDrive sincroniza y puede bloquear archivos).

Debe contener, como mínimo:

```
Dockerfile
docker-compose.yml
INICIAR_JHOMOFIT.bat
DETENER_JHOMOFIT.bat
package.json
app/  lib/  components/  public/
```

---

## 4. Iniciar la aplicación

1. Verifica que **Docker Desktop esté abierto** y en “Engine running”.
2. Haz **doble clic en `INICIAR_JHOMOFIT.bat`**.

La primera vez tarda **entre 3 y 10 minutos** (descarga la imagen de Node y compila la app). Las siguientes veces tarda segundos.

Cuando termine, se abre solo el navegador en:

**http://localhost:3002**

### Primer ingreso

- Usuario: `jhoelmoises`
- Contraseña: `Jhomofit2026!`

> **Cámbiala de inmediato** en `Ajustes → Seguridad`. Esa contraseña es pública (está en el código).

---

## 5. Uso diario

| Acción | Cómo |
|---|---|
| Abrir la app | Abre Docker Desktop → doble clic en `INICIAR_JHOMOFIT.bat` |
| Cerrar la app | Doble clic en `DETENER_JHOMOFIT.bat` |
| Solo reiniciar | `INICIAR_JHOMOFIT.bat` otra vez (reutiliza lo ya construido) |
| Ver si está corriendo | `docker compose ps` dentro de la carpeta |

La app queda escuchando **solo en tu equipo** (`localhost`). No es visible desde otras redes.

---

## 6. Dónde están tus datos

Todo vive en un **volumen Docker** llamado `jhomofit_data`:

- Base de datos: `jhomofit_database.db`
- Fotos de progreso: `photos/`

Ese volumen **sobrevive** a reinicios, apagones y actualizaciones de la app. Solo se borra si ejecutas `docker compose down -v` (destructivo).

### Respaldo (hazlo cada semana)

La app ya trae respaldo completo desde la interfaz: descarga un ZIP con la base de datos **y** las fotos.

Guarda ese ZIP en un disco externo o en la nube. Es tu única copia de seguridad real.

### Restaurar

`Ajustes → Restaurar` y sube el ZIP. La app conserva las fotos anteriores antes de reemplazarlas.

---

## 7. Pasar los datos de otra PC (migración)

Si Jhoel ya tiene clientes cargados y quieres empezar con esa información:

1. **En la PC de Jhoel:** `Ajustes → Respaldo` → descarga el ZIP.
2. **En tu PC:** instala la app (pasos 2 a 4) y entra con la cuenta inicial.
3. Ve a `Ajustes → Restaurar`, sube el ZIP y espera la confirmación.
4. Recarga la página.

Si prefieres empezar **de cero**, no hagas nada: la base se crea sola con el catálogo de ejercicios y la configuración de marca.

---

## 8. Si algo falla

| Síntoma | Causa probable | Solución |
|---|---|---|
| “Docker no está instalado” | Docker Desktop no instalado | Instálalo (paso 2) y reinicia |
| “Docker Desktop no está corriendo” | App cerrada | Ábrela y espera “Engine running” |
| El navegador no abre / “no se puede acceder” | El contenedor aún arranca | Espera 1 minuto y recarga; revisa `docker compose logs --tail 50` |
| “port is already allocated” | El puerto 3002 está ocupado | En `docker-compose.yml` cambia `"3002:3002"` por `"3003:3002"` y usa `http://localhost:3003` |
| “unable to open database file” (solo Linux) | Permisos del volumen | `sudo chown -R 1000:1000 data` (si usas carpeta en vez de volumen) |
| La app se ve pero no carga datos | Contenedor reiniciándose | `docker compose logs -f` y busca el error real |
| Olvidé la contraseña | — | Ver el comando de abajo |

### Restablecer la contraseña

Con la app **sin uso** (nadie operando), en la carpeta del proyecto:

```bash
docker exec jhomofit node -e "const D=require('better-sqlite3');const b=require('bcryptjs');const db=new D('/app/data/jhomofit_database.db');db.prepare('UPDATE Users SET passwordHash=? WHERE username=?').run(b.hashSync('NuevaClave2026!',10),'jhoelmoises');console.log('Contrasena actualizada')"
```

Entra con `NuevaClave2026!` y cámbiala otra vez desde Ajustes.

---

## 9. Acceder desde el celular (opcional, requiere HTTPS)

La app marca la cookie de sesión como `Secure` en producción. Eso significa:

- ✅ Funciona en `http://localhost:3002` (mismo equipo).
- ❌ **No funciona** en `http://192.168.x.x:3002` desde el teléfono: el login se queda en bucle.

Para usarla desde el móvil hay que ponerle HTTPS delante (por ejemplo un proxy Caddy con certificado local, o Tailscale con HTTPS). Pídele a Jhoel que lo configure; no lo hagas tú por tu cuenta.

> **Importante:** nunca abras el puerto 3002 directamente a internet. Contiene datos de salud de tus alumnos.

---

## 10. Actualizar a una versión nueva

1. Detén la app con `DETENER_JHOMOFIT.bat`.
2. Reemplaza los archivos del proyecto por los nuevos, **conservando** tu archivo `.env`.
3. Ejecuta `INICIAR_JHOMOFIT.bat` (reconstruye la imagen).
4. Tus datos siguen intactos en el volumen.

Antes de actualizar, descarga un respaldo ZIP por si acaso.

---

## Para quien entrega el proyecto (checklist de Jhoel)

**Incluir en el ZIP:**

- `app/`, `components/`, `lib/`, `public/`, `scripts/`
- `package.json`, `package-lock.json`
- `next.config.js`, `postcss.config.js`, `tailwind.config.js`, `tsconfig.json`, `next-env.d.ts`, `eslint.config.mjs`, `middleware.ts`
- `Dockerfile`, `docker-compose.yml`, `.dockerignore`, `.env.example`
- `INICIAR_JHOMOFIT.bat`, `DETENER_JHOMOFIT.bat`, `GUIA_INSTALACION.md`

**Excluir siempre:**

- `node_modules/` (500 MB y no sirve: son binarios de Windows)
- `.next/` y `tsconfig.tsbuildinfo`
- `.env.local` (contiene **tu** secreto de sesión)
- `.test-tmp/`, `tests/`, `test-results/`

**Decidir aparte:**

- `data/` → inclúyelo **solo** si vas a migrar tus clientes reales. Contiene datos personales y de salud; entrégalo con acuerdo de confidencialidad y haz que cambie la contraseña.
- `iniciar_jhomofit.bat` (el antiguo) tiene tu ruta fija `C:\Users\user\...`: no lo incluyas, usa el nuevo.

**Antes de entregar:**

1. Genera un secreto nuevo para él (el `.bat` lo hace solo en la primera ejecución).
2. Explícale que debe cambiar `jhoelmoises / Jhomofit2026!` al primer ingreso.
3. Enséñale el respaldo ZIP: es su única protección ante pérdida de datos.
