#!/bin/sh
# Single-container: local PostgreSQL + PostGIS, then Prisma migrate, then Bun API.
set -e

PGDATA="${PGDATA:-/var/lib/postgresql/data}"

if [ -z "$POSTGRES_USER" ] || [ -z "$POSTGRES_PASSWORD" ] || [ -z "$POSTGRES_DB" ]; then
    echo "Missing Postgres Configuration"
    exit 1
fi

if [ -z "$AUTH_SECRET" ] && [ "$NODE_ENV" = "production" ]; then
    echo "Missing auth secret in production"
    exit 1
fi

mkdir -p "$PGDATA"
chown -R postgres:postgres "$PGDATA"

if [ ! -f "$PGDATA/PG_VERSION" ]; then
  echo "Initializing PostgreSQL data directory..."
  gosu postgres initdb -D "$PGDATA" --encoding=UTF8 --locale=C
fi

cleanup() {
  echo "Stopping PostgreSQL..."
  gosu postgres pg_ctl -D "$PGDATA" -m fast stop 2>/dev/null || true
}
trap cleanup EXIT

echo "Starting PostgreSQL..."
gosu postgres pg_ctl -D "$PGDATA" -l /tmp/postgres.log -w start

until gosu postgres pg_isready -q -d postgres; do
  sleep 0.2
done

echo "Ensuring database role and database exist..."
gosu postgres psql -v ON_ERROR_STOP=1 -d postgres -c \
  "CREATE USER \"${POSTGRES_USER}\" WITH PASSWORD '${POSTGRES_PASSWORD}';" 2>/dev/null \
  || gosu postgres psql -v ON_ERROR_STOP=1 -d postgres -c \
  "ALTER USER \"${POSTGRES_USER}\" WITH PASSWORD '${POSTGRES_PASSWORD}';"

DB_EXISTS=$(gosu postgres psql -tAc "SELECT 1 FROM pg_database WHERE datname = '${POSTGRES_DB}'" postgres 2>/dev/null | tr -d '[:space:]')
if [ "$DB_EXISTS" != "1" ]; then
  gosu postgres psql -v ON_ERROR_STOP=1 -d postgres -c \
    "CREATE DATABASE \"${POSTGRES_DB}\" OWNER \"${POSTGRES_USER}\";"
fi

echo "Creating PostGIS extension..."
gosu postgres psql -v ON_ERROR_STOP=1 -d "$POSTGRES_DB" -c "CREATE EXTENSION IF NOT EXISTS postgis;"

gosu postgres psql -v ON_ERROR_STOP=1 -d "$POSTGRES_DB" -c \
  "GRANT ALL ON SCHEMA public TO \"${POSTGRES_USER}\";"

if [ -z "$DATABASE_URL" ]; then
  export DATABASE_URL="postgresql://${POSTGRES_USER}:${POSTGRES_PASSWORD}@127.0.0.1:5432/${POSTGRES_DB}?schema=public"
fi

cd /app
echo "Applying Prisma migrations..."
bunx prisma migrate deploy

echo "Starting API on port 3000..."
exec bun run ./src/index.ts
