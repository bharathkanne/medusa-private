# syntax=docker/dockerfile:1.7

# ==========================================
# Stage 1: Base
# ==========================================
FROM node:24.24.0-trixie-slim AS base

RUN apt-get update \
    && apt-get upgrade -y --no-install-recommends \
    && rm -rf /var/lib/apt/lists/*

ENV NEXT_TELEMETRY_DISABLED=1

WORKDIR /app

# ==========================================
# Stage 2: Dependencies
# ==========================================
FROM base AS dependencies

ENV PNPM_HOME="/pnpm" \
    PATH="/pnpm:$PATH"

RUN corepack enable \
    && corepack prepare pnpm@10.12.3 --activate

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/storefront/package.json ./apps/storefront/

RUN --mount=type=cache,id=storefront-pnpm,target=/pnpm/store \
    --mount=type=secret,id=npmrc,target=/root/.npmrc,required=false \
    pnpm install --frozen-lockfile \
    --filter @dtc/storefront...

# ==========================================
# Stage 3: Build
# ==========================================
FROM dependencies AS builder

COPY apps/storefront ./apps/storefront

ARG NEXT_PUBLIC_MEDUSA_BACKEND_URL
ARG NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY
ARG NEXT_PUBLIC_BASE_URL
ARG NEXT_PUBLIC_DEFAULT_REGION=dk

ENV DOCKER_BUILD=true \
    NEXT_PUBLIC_MEDUSA_BACKEND_URL=${NEXT_PUBLIC_MEDUSA_BACKEND_URL} \
    NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY=${NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY} \
    NEXT_PUBLIC_BASE_URL=${NEXT_PUBLIC_BASE_URL} \
    NEXT_PUBLIC_DEFAULT_REGION=${NEXT_PUBLIC_DEFAULT_REGION}

RUN test -n "$NEXT_PUBLIC_MEDUSA_BACKEND_URL" \
    && test -n "$NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY" \
    && test -n "$NEXT_PUBLIC_BASE_URL"

RUN mkdir -p apps/storefront/public \
    && pnpm --filter @dtc/storefront build

RUN test -f apps/storefront/.next/standalone/apps/storefront/server.js

# ==========================================
# Stage 4: Production Runtime
# ==========================================
FROM base AS runtime

ENV NODE_ENV=production \
    PORT=8000 \
    HOSTNAME=0.0.0.0 \
    NEXT_TELEMETRY_DISABLED=1

COPY --from=builder --chown=node:node \
    /app/apps/storefront/.next/standalone ./

COPY --from=builder --chown=node:node \
    /app/apps/storefront/.next/static ./apps/storefront/.next/static

COPY --from=builder --chown=node:node \
    /app/apps/storefront/public ./apps/storefront/public

RUN mkdir -p /app/apps/storefront/.next/cache \
    && chown -R node:node /app/apps/storefront/.next/cache

USER node

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=10s \
    --start-period=30s --retries=3 \
    CMD node -e "fetch('http://127.0.0.1:8000/dk/store').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "apps/storefront/server.js"]
