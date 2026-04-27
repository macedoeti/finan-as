FROM node:22-alpine AS base
WORKDIR /app
RUN corepack enable

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json tsconfig.base.json prettier.config.mjs ./
COPY apps/api/package.json apps/api/package.json
COPY packages/config/package.json packages/config/package.json
COPY packages/types/package.json packages/types/package.json
COPY packages/utils/package.json packages/utils/package.json
COPY packages/ui/package.json packages/ui/package.json
RUN pnpm install --filter @acme/api... --frozen-lockfile

FROM deps AS build
COPY . .
RUN pnpm exec prisma generate --schema prisma/schema.prisma
RUN pnpm --filter @acme/api build

FROM base AS runner
ENV NODE_ENV=production
COPY --from=build /app /app
USER node
EXPOSE 3001
CMD ["sh", "-c", "pnpm exec prisma migrate deploy --schema prisma/schema.prisma && pnpm --filter @acme/api prisma:seed && pnpm --filter @acme/api start"]
