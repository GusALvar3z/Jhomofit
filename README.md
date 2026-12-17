# JHOMOFIT STUDIO

Aplicación web de gestión fitness construida con Next.js 15 y SQLite (`better-sqlite3`), lista para ejecutarse con Docker.

## Inicio rápido (con Docker)

Asegúrate de tener **Docker Desktop** abierto y en ejecución (*Engine running*).

### 1. Descargar el proyecto

```bash
git clone https://github.com/GusALvar3z/Jhomofit-V2
cd "Jhomofit proyect"
```

### 2. Iniciar la aplicación

#### Opción A: Windows (automático)
Haz doble clic en **`iniciar_jhomofit.bat`**.
- Crea automáticamente el archivo `.env` con un secreto de sesión único si no existe.
- Construye la imagen y levanta el contenedor en segundo plano.
- Abre el navegador en `http://localhost:3002`.

Para detener la aplicación, haz doble clic en **`DETENER_JHOMOFIT.bat`**.

#### Opción B: Terminal (Windows / macOS / Linux)
1. Crea tu archivo `.env` a partir de `.env.example`:
   ```bash
   cp .env.example .env
   ```
   Edita `.env` y cambia `JHOMOFIT_SESSION_SECRET` por un valor largo y único (por ejemplo, generado con `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`).

2. Levanta el contenedor:
   ```bash
   docker compose up -d --build
   ```

3. Abre **`http://localhost:3002`** en tu navegador.

## Documentación adicional

- [GUIA_INSTALACION.md](GUIA_INSTALACION.md) — Guía completa paso a paso, primer ingreso, respaldos y migración de datos.
- [DOCUMENTACION_TECNICA.md](DOCUMENTACION_TECNICA.md) — Arquitectura y detalles técnicos.
