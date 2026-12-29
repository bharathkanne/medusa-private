
# syntax=docker/dockerfile:1.7

# =========================
# Stage 1: Build
# =========================
FROM node:24.24.0-trixie-slim AS builder

ENV PNPM_HOME="/pnpm"
ENV PATH="/pnpm:$PATH"
ENV NODE_ENV=development

RUN corepack enable && \
    corepack prepare pnpm@10.12.3 --activate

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
# Stage 2: Standalone production dependencies
# =========================
FROM builder AS production-deps

# Move outside the original pnpm workspace
WORKDIR /standalone

COPY --from=builder /app/apps/backend/.medusa/server/ ./

# Install actual production dependencies locally
RUN pnpm install --prod --no-frozen-lockfile \
    --config.node-linker=hoisted

# Verify the CLI exists
RUN test -x /standalone/node_modules/.bin/medusa

# =========================
# Stage 3: Runtime
# =========================
FROM node:24.24.0-trixie-slim AS runtime

ENV NODE_ENV=production \
    PORT=9000 \
    HOME=/home/node \
    PATH="/app/node_modules/.bin:$PATH"

WORKDIR /app

COPY --from=production-deps --chown=node:node /standalone/ ./

RUN install -d -o node -g node -m 0750 \
    /app/.cache \
    /app/uploads
RUN mkdir -p /home/node/.config/medusa \
    && chown -R node:node /home/node
RUN mkdir -p /app/.cache \
    && chown -R node:node /app

# syntax=docker/dockerfile:1

RUN --mount=type=cache,target=/var/cache/apt,sharing=locked \
    --mount=type=cache,target=/var/lib/apt/lists,sharing=locked \
    apt-get update \
    && apt-get upgrade -y --no-install-recommends

USER node


EXPOSE 9000

HEALTHCHECK \
    --interval=30s \
    --timeout=5s \
    --start-period=60s \
    --retries=3 \
    CMD node -e "fetch('http://127.0.0.1:9000/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["medusa", "start", "--host", "0.0.0.0", "--port", "9000"]
