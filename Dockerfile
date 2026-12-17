# syntax=docker/dockerfile:1

# ============================================================
#  JHOMOFIT STUDIO - imagen de produccion
#  Next.js 15 + better-sqlite3 (modulo nativo) + fotos en disco
# ============================================================

# ---------- Etapa 1: dependencias + build ----------
FROM node:22-bookworm-slim AS builder

ENV NEXT_TELEMETRY_DISABLED=1

# better-sqlite3 es un modulo nativo: si no hay binario precompilado
# para esta plataforma, necesita python3/make/g++ para compilarse.
RUN apt-get update \
 && apt-get install -y --no-install-recommends python3 make g++ ca-certificates \
 && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Primero solo los manifiestos: cachea la capa de dependencias.
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY . .

# El build de Next necesita las devDependencies (typescript, tailwind...).
# Despues se eliminan para que la imagen final no las lleve.
RUN npm run build \
 && npm prune --omit=dev

# ---------- Etapa 2: runtime ----------
FROM node:22-bookworm-slim AS runner

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3002

WORKDIR /app

# Aqui se monta el volumen: SQLite (jhomofit_database.db) + data/photos.
RUN mkdir -p /app/data && chown -R node:node /app

COPY --from=builder --chown=node:node /app/package.json ./package.json
COPY --from=builder --chown=node:node /app/node_modules ./node_modules
COPY --from=builder --chown=node:node /app/.next ./.next
COPY --from=builder --chown=node:node /app/public ./public
COPY --from=builder --chown=node:node /app/next.config.js ./next.config.js

# No corremos como root.
USER node

EXPOSE 3002

# /login esta permitido por el middleware, sirve como sonda de salud.
HEALTHCHECK --interval=30s --timeout=5s --start-period=25s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3002/login').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "node_modules/next/dist/bin/next", "start", "-H", "0.0.0.0", "-p", "3002"]
