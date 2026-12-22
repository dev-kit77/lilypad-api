# Lilypad API

This repo contains the REST API for Lilypad, a forum focused on micro-locality and fostering conversations among nearby users. A companion [Mobile Client](https://github.com/dev-kit77/lilypad-mobile) is in development alongside the API. 

---

## API overview

- **Runtime** [Bun](https://bun.com) is used as a fast all-in-one JavaScript runtime to serve endpoints.
- **Authentication** is handled with [Better Auth](https://www.better-auth.com/), mounted under `/api/auth/*` (Better Auth handler for `GET`/`POST`).
- **Authorization** uses two roles: **user** (default) and **admin** (for moderation and admin-only routes).
- **Protected CRUD-style operations** are exposed by the API for core resources such as users, posts, replies, votes, reports, and locality-aware feeds, with validation on inputs and structured error responses.
- **Interactive documentation** is served at **`/swagger`** when the server is not running in production
- **Rate limiting** is applied per client IP using a custom middleware, and counters are stored in **Redis** for fast storage/retrieval.

---

## Running the API

A Docker Compose project is used to build the API Services and then manage the API container and is multi-arch: amd64 + arm64.

Compose creates three persistent services:
- **redis** - For storage of rate limiting counters.
- **postgres** - [PostgreSQL](https://www.postgresql.org) install is a custom image based on the offical [postgres:16-trixie](https://hub.docker.com/layers/library/postgres/16-trixie/) Debian Trixie Image, with [PostGIS](https://postgis.net) then installed and initalized on the database as an extention. The custom image can be replaced with the official [postgis/postgis:16-3.7](https://hub.docker.com/layers/postgis/postgis/16-3.7/) image, but this image is only available for amd64 systems and breaks cross platform.
- **lilypad** - The main API container based on the offical [oven/bun:1.4.5-slim](https://hub.docker.com/layers/oven/bun/1.4.5-slim/) Debian Trixie image, with production dependencies then installed and the API started

Compose also creates a temporary bootstrap service **migrate** to apply prisma migrations to the database. This then allows the database to be used with the prisma client generated for use by the API.

### Setup
Compose requires a .env file to be present. [.env-example](.env-example) is provided as a base that can be copied and tweaked as a starting point. The example .env will allow the API to run without changes but is not recommended for security reasons. This basic guide assumes a standard shell setup.

**Step 1:**

Download the [Latest Release](https://github.com/dev-kit77/lilypad-api/releases/latest) from the GitHub Repo or clone the repository:

```sh
git clone https://github.com/dev-kit77/lilypad-api.git
```

Then navigate into the repository folder with:

```sh
cd lilypad-api
```

**Step 2:**

Copy the [.env-example](.env-example) into .env:

```sh
cp .env-example .env
```

This creates a base .env file that you can now tweak before running the API if you wish.

**Step 3:**

This step is _optional_ but highly recommended if you plan on publicly exposing the API.
Generate an auth secret to be used with Better Auth, for example Better Auth recommends as a minimum:

```sh
openssl rand -base64 32
```

The output should should then be copied into .env in the place of `AUTH_SECRET`:

```sh
AUTH_SECRET={replace-with-generated-secret}
```

Secret values must be at least 32 characters and generated with high entropy for true security.

**Step 4:**

Start the Docker stack with:

```sh
docker compose up --build
```

This is a ready-to-go, cross-platform setup that starts the PostgreSQL Database with Prisma migrations applied, Redis and Bun API services.

---

## API Endpoint Documentation

This can be found in the separate [API Endpoints](API-endpoints.md) file. The documentation can also be accessed through the /swagger implementation in a development enviroment.
