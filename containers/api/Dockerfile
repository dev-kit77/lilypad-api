FROM oven/bun:1.4.5-slim AS base
WORKDIR /app
COPY package.json bun.lock ./

# Full deps - shared by prisma generate + migrate
FROM base AS deps
RUN bun install --frozen-lockfile

# Prod-only deps
FROM base AS prod
RUN bun install --production --frozen-lockfile

# Generates Prisma client
FROM deps AS gen
COPY prisma ./prisma
COPY prisma.config.ts ./
RUN DATABASE_URL="postgresql://build:build@127.0.0.1:5432/build?schema=public" \
    bun --bun run prisma generate

# Migration runner
FROM deps AS migrate
COPY prisma ./prisma
COPY prisma.config.ts ./
CMD ["bun", "--bun", "run", "prisma", "migrate", "deploy"]

# Fresh runtime image
FROM oven/bun:1.4.5-slim AS runtime

WORKDIR /app
COPY package.json bun.lock ./

RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates curl \
  && rm -rf /var/lib/apt/lists/*

# Fetch production dependencies
COPY --from=prod /app/node_modules ./node_modules

# Fetch prisma client
COPY --from=gen /app/generated ./generated

# Copy main code
COPY src ./src
COPY lib ./lib

# Copy Pre-exec script
COPY containers/api/docker-entrypoint.sh /docker-entrypoint.sh
# Normalise for windows checkout
RUN sed -i 's/\r$//' /docker-entrypoint.sh && chmod +x /docker-entrypoint.sh

EXPOSE 3000

ENTRYPOINT ["/docker-entrypoint.sh"]
CMD ["bun", "run", "./src/index.ts"]
