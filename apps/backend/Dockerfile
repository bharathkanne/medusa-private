# syntax=docker/dockerfile:1.7

# =========================
# Stage 0: Patched base image
# =========================
FROM node:24.24.0-trixie-slim AS base

USER root

RUN apt-get update \
    && apt-get upgrade -y --no-install-recommends \
    && rm -rf /var/lib/apt/lists/*

# =========================
# Stage 1: Build
# =========================
FROM base AS builder

ENV PNPM_HOME="/pnpm" \
    PATH="/pnpm:$PATH" \
    NODE_ENV=development

RUN corepack enable \
    && corepack prepare pnpm@10.12.3 --activate

WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/backend/package.json ./apps/backend/

RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    --mount=type=secret,id=npmrc,target=/root/.npmrc,required=false \
    pnpm install --frozen-lockfile --filter backend...

COPY apps/backend ./apps/backend

ARG MEDUSA_BACKEND_URL
ENV MEDUSA_BACKEND_URL=${MEDUSA_BACKEND_URL}

RUN pnpm --filter backend exec medusa build

# =========================
# Stage 2: Production dependencies
# =========================
FROM builder AS production-deps

WORKDIR /standalone

COPY --from=builder /app/apps/backend/.medusa/server/ ./

RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    --mount=type=secret,id=npmrc,target=/root/.npmrc,required=false \
    pnpm install --prod --no-frozen-lockfile \
    --config.node-linker=hoisted

RUN test -x /standalone/node_modules/.bin/medusa

# =========================
# Stage 3: Runtime
# =========================
FROM base AS runtime

ENV NODE_ENV=production \
    PORT=9000 \
    HOME=/home/node \
    PATH="/app/node_modules/.bin:$PATH"

WORKDIR /app

# Remove unnecessary runtime package management tools
RUN rm -rf \
      /usr/local/lib/node_modules/npm \
      /usr/local/lib/node_modules/corepack \
    && rm -f \
      /usr/local/bin/npm \
      /usr/local/bin/npx \
      /usr/local/bin/corepack \
      /usr/local/bin/pnpm \
      /usr/local/bin/pnpx \
      /usr/local/bin/yarn \
      /usr/local/bin/yarnpkg

COPY --from=production-deps --chown=node:node /standalone/ ./

RUN install -d -o node -g node -m 0750 \
    /app/.cache \
    /app/uploads \
    /home/node/.config \
    /home/node/.config/medusa

USER node

EXPOSE 9000

HEALTHCHECK \
    --interval=30s \
    --timeout=5s \
    --start-period=60s \
    --retries=3 \
    CMD node -e "fetch('http://127.0.0.1:9000/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["medusa", "start", "--host", "0.0.0.0", "--port", "9000"]
