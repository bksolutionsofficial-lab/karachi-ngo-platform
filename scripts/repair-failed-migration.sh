#!/usr/bin/env bash
#
# Clear a failed Flyway migration so the API can start again.
#
# Flyway never rolls a migration back. A statement that fails half-way leaves the
# rows it already wrote in place and records the attempt as `success = false`.
# From then on every start aborts at validation, because Flyway cannot tell
# whether the schema is in a state its script expects.
#
# `flyway repair` removes those rows. This runs the same deletion directly,
# because the repair goal is not configured in this project and shelling into a
# Maven image to run it would need a second container.
#
# Every statement in V9 is keyed on a slug, so a half-applied run is safe to
# repeat: the re-run updates the rows it already wrote and leaves the rest.
#
#   ./scripts/repair-failed-migration.sh
#
set -euo pipefail

DB_USER="${POSTGRES_USER:-ngo_app}"
DB_NAME="${POSTGRES_DB:-ngo_platform}"
CONTAINER="${POSTGRES_CONTAINER:-ngo-postgres}"

echo "Failed migrations before repair:"
docker exec "$CONTAINER" psql -U "$DB_USER" -d "$DB_NAME" \
  -c "select installed_rank, version, description, success
        from flyway_schema_history
       where success = false
       order by installed_rank;"

read -r -p "Delete these rows and let Flyway re-run them? [y/N] " reply
case "$reply" in
  [yY]*) ;;
  *) echo "Nothing changed."; exit 0 ;;
esac

docker exec "$CONTAINER" psql -U "$DB_USER" -d "$DB_NAME" -c \
  "delete from flyway_schema_history where success = false;"

echo
echo "Removed. Restart the API so it re-runs the migration:"
echo "  docker compose -f infrastructure/docker/docker-compose.yml up -d --build api"
echo
echo "Then watch it come up:"
echo "  docker logs -f ngo-api"
