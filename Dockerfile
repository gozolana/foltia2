FROM node:22-bookworm AS base

RUN apt-get update && apt-get install -y \
    git \
    curl \
    ffmpeg \
    && rm -rf /var/lib/apt/lists/*
    
RUN npm install -g pnpm

USER node

WORKDIR /app

CMD sleep infinity

FROM base AS development

COPY --chown=node:node package.json pnpm-lock.yaml ./

RUN pnpm install --frozen-lockfile

# CMD ["pnpm", "dev"]

FROM base AS builder

COPY --chown=node:node package.json pnpm-lock.yaml ./

RUN pnpm install --frozen-lockfile

COPY --chown=node:node . ./

RUN pnpm build

FROM node:22-bookworm-slim AS production

RUN apt-get update && apt-get install -y \
    ffmpeg \
    && rm -rf /var/lib/apt/lists/*

USER node

WORKDIR /app

COPY --from=builder --chown=node:node /app/.output ./

CMD ["node", "server/index.mjs"]
