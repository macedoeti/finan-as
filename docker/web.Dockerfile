FROM node:22-alpine AS base
WORKDIR /app
RUN corepack enable

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json tsconfig.base.json prettier.config.mjs ./
COPY apps/web/package.json apps/web/package.json
COPY packages/config/package.json packages/config/package.json
COPY packages/types/package.json packages/types/package.json
COPY packages/utils/package.json packages/utils/package.json
COPY packages/ui/package.json packages/ui/package.json
RUN pnpm install --filter @acme/web... --frozen-lockfile

ARG NEXT_PUBLIC_API_URL=http://localhost:3001/api
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL

FROM deps AS build
COPY . .
RUN pnpm --filter @acme/web build

FROM base AS runner
ENV NODE_ENV=production
ENV NEXT_PUBLIC_API_URL=http://localhost:3001/api
COPY --from=build /app /app
USER node
EXPOSE 3000
CMD ["pnpm", "--filter", "@acme/web", "start"]
