#!/usr/bin/env bash
#
# Start the backend against a database, using the JDK you already have.
#
# WHY THIS EXISTS
# ---------------
# docs/RUNNING_LOCALLY.md offers two paths: full Docker (API in a container) and
# a manual path that lists eight `export` lines you have to retype. If you have a
# JDK and Maven but no desire to containerise the API, the manual path was the
# only option and easy to get wrong — a missing SPRING_DATASOURCE_USERNAME fails
# with "password authentication failed", which reads like a database problem and
# is actually a shell problem.
#
# This script is the manual path, spelled once.
#
# WHAT IT DOES
# ------------
#   1. Checks for java 21 and Maven (or mvnw).
#   2. Starts ONLY PostgreSQL in Docker, on 5432. The API runs on your machine,
#      so `mvn spring-boot:run` restarts in seconds instead of rebuilding an image.
#   3. Waits for Postgres to accept connections.
#   4. Creates the database if it does not exist.
#   5. Runs the API in the foreground with the right environment.
#
# If you have no Docker, it tells you what to install rather than half-starting
# something. A local PostgreSQL 16 works too — pass --no-docker and it will only
# verify the connection and run the API.
#
# USAGE
#   ./backend/run-local.sh              # Docker for Postgres, API on the host
#   ./backend/run-local.sh --no-docker  # use a PostgreSQL you already run
#   ./backend/run-local.sh --db-only    # start Postgres and stop (for IDE runs)
#
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
COMPOSE="$ROOT/infrastructure/docker/docker-compose.yml"

DB_NAME="${DB_NAME:-ngo_platform}"
DB_USER="${DB_USER:-ngo_app}"
DB_PASSWORD="${DB_PASSWORD:-change-me-local-only}"
DB_PORT="${DB_PORT:-5432}"

USE_DOCKER=1
DB_ONLY=0

for arg in "$@"; do
  case "$arg" in
    --no-docker) USE_DOCKER=0 ;;
    --db-only)   DB_ONLY=1 ;;
    -h|--help)   sed -n '2,40p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) echo "Unknown option: $arg (try --help)" >&2; exit 2 ;;
  esac
done

say()  { printf '\n\033[1;36m%s\033[0m\n' "$*"; }
ok()   { printf '  \033[32m✓\033[0m %s\n' "$*"; }
warn() { printf '  \033[33m!\033[0m %s\n' "$*"; }
die()  { printf '\n\033[1;31m%s\033[0m\n' "$*" >&2; exit 1; }

# ---------------------------------------------------------------- toolchain

say "Checking what you have"

if ! command -v java >/dev/null 2>&1; then
  die "java not found. Install JDK 21 — https://adoptium.net — then run this again."
fi

JAVA_RAW="$(java -version 2>&1 | head -1)"
JAVA_MAJOR="$(printf '%s' "$JAVA_RAW" | sed -E 's/.*version "([0-9]+).*/\1/')"
if [ "${JAVA_MAJOR:-0}" -lt 21 ]; then
  die "Java 21 or newer is required; found: $JAVA_RAW
     The build sets <release>21</release>, so an older JDK cannot compile it."
fi
ok "$JAVA_RAW"

if [ -x "$ROOT/backend/mvnw" ]; then
  MVN=("$ROOT/backend/mvnw")
  ok "Maven wrapper (backend/mvnw)"
elif command -v mvn >/dev/null 2>&1; then
  MVN=(mvn)
  ok "$(mvn -v 2>/dev/null | head -1)"
else
  die "Maven not found and there is no backend/mvnw.
     Install Maven — https://maven.apache.org/download.cgi — or use the Docker path:
       docker compose -f infrastructure/docker/docker-compose.yml up -d --build"
fi

# ---------------------------------------------------------------- database

if [ "$USE_DOCKER" -eq 1 ]; then
  if ! command -v docker >/dev/null 2>&1; then
    die "docker not found.

     You have two options:
       a) Install Docker Desktop, then re-run this script (it starts only Postgres), or
       b) Use a PostgreSQL you already run and re-run with --no-docker:

          createdb -U postgres $DB_NAME
          ./backend/run-local.sh --no-docker"
  fi

  say "Starting PostgreSQL only (the API runs on your machine)"
  docker compose -f "$COMPOSE" up -d postgres
  ok "container: $(docker compose -f "$COMPOSE" ps --format '{{.Name}} {{.State}}' postgres 2>/dev/null || echo ngo-postgres)"
else
  say "Using a PostgreSQL you already run on port $DB_PORT"
fi

say "Waiting for PostgreSQL to accept connections"
for attempt in $(seq 1 60); do
  if docker compose -f "$COMPOSE" exec -T postgres \
      pg_isready -U "$DB_USER" -d postgres >/dev/null 2>&1; then
    ok "ready after ${attempt}s"
    break
  fi
  if [ "$attempt" -eq 60 ]; then
    die "PostgreSQL did not become ready in 60s. Look at:
       docker compose -f infrastructure/docker/docker-compose.yml logs postgres"
  fi
  sleep 1
done

# The container's entrypoint creates DB_NAME on first boot. If the volume is old
# it may not exist, so create it idempotently.
if [ "$USE_DOCKER" -eq 1 ]; then
  docker compose -f "$COMPOSE" exec -T postgres \
    psql -U "$DB_USER" -d postgres -tAc \
    "SELECT 1 FROM pg_database WHERE datname='$DB_NAME'" | grep -q 1 \
    || docker compose -f "$COMPOSE" exec -T postgres \
         createdb -U "$DB_USER" "$DB_NAME"
  ok "database $DB_NAME present"
fi

if [ "$DB_ONLY" -eq 1 ]; then
  say "Database is up. Point your IDE at it:"
  cat <<EOF

    URL      jdbc:postgresql://localhost:$DB_PORT/$DB_NAME
    User     $DB_USER
    Password $DB_PASSWORD

  Then run NgoPlatformApplication with the profile 'local'.
EOF
  exit 0
fi

# ---------------------------------------------------------------- API

say "Starting the API — Flyway will migrate on first run"
cat <<EOF

    URL       http://localhost:8080
    Health    http://localhost:8080/actuator/health
    API docs  http://localhost:8080/swagger-ui.html
    Admin     admin@ngo.local / ChangeMe-Local-Only-1!

  The first start runs V1–V6, which takes a few seconds.
  Press Ctrl+C to stop. The database keeps running.

EOF

cd "$ROOT/backend"

# Spring reads these directly; the same names compose sets for the container.
export SPRING_PROFILES_ACTIVE=local
export SPRING_DATASOURCE_URL="jdbc:postgresql://localhost:${DB_PORT}/${DB_NAME}"
export SPRING_DATASOURCE_USERNAME="$DB_USER"
export SPRING_DATASOURCE_PASSWORD="$DB_PASSWORD"
export BOOTSTRAP_ADMIN_EMAIL="${BOOTSTRAP_ADMIN_EMAIL:-admin@ngo.local}"
export BOOTSTRAP_ADMIN_PASSWORD="${BOOTSTRAP_ADMIN_PASSWORD:-ChangeMe-Local-Only-1!}"
# Blank is fine locally: JwtService generates an ephemeral key and logs that it did.
export JWT_SECRET="${JWT_SECRET:-}"

exec "${MVN[@]}" -q spring-boot:run
