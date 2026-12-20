FROM node:22-alpine AS base
RUN corepack enable && corepack prepare pnpm@10.6.2 --activate
WORKDIR /app

FROM base AS build
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY packages/shared ./packages/shared
COPY packages/ui ./packages/ui
COPY apps/admin ./apps/admin
RUN pnpm install --frozen-lockfile --filter @fitduel/admin...
RUN pnpm --filter @fitduel/shared build && pnpm --filter @fitduel/admin build

FROM base AS runtime
ENV NODE_ENV=production
COPY --from=build /app ./
WORKDIR /app/apps/admin
EXPOSE 3002
CMD ["pnpm", "start"]
