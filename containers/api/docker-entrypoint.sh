#!/bin/sh
set -e

#check if db user provided
if [ -z "$DATABASE_URL" ]; then
    echo "Missing Postgres Configuration!"
    exit 1
fi

if [ -z "$AUTH_SECRET" ] && [ "$NODE_ENV" = "production" ]; then
    echo "Missing auth secret in production"
    exit 1
fi

exec "$@"
