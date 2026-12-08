#!/usr/bin/env bash
#
# Clear the rows that stop Flyway from starting, then restart the API.
#
# Two different failures look the same from outside — the container restarts
# forever and the health endpoint sends no data — and they need different rows
# deleted:
#
#   1. "Detected failed migration to version N"
#      A statement failed part-way. Flyway never rolls back, so it records the
#      attempt with success = false and refuses every later start.
#
#   2. "Migration checksum mismatch for migration N"
#      A file was edited after it had been applied. Flyway compares the checksum
#      it recorded against the one the file has now, and stops when they differ,
#      because the schema no longer matches the history that describes it.
#
# Case 2 has no repair that keeps the data honest: the correct fix is to put the
# file back and add a new migration, which is what this repository does. Deleting
# the history row and re-running would re-apply statements against rows that
# already exist — the migrations are guarded, so it is usually harmless, but it is
# not the right first move and this script does not do it silently.
#
#   ./scripts/repair-failed-migration.sh
#
set -euo pipefail

DB_USER="${POSTGRES_USER:-ngo_app}"
DB_NAME="${POSTGRES_DB:-ngo_platform}"
CONTAINER="${POSTGRES_CONTAINER:-ngo-postgres}"

psql_run() {
  docker exec "$CONTAINER" psql -U "$DB_USER" -d "$DB_NAME" "$@"
}

echo "=== failed migrations ==="
psql_run -c "select installed_rank, version, description, success
               from flyway_schema_history
              where not success
              order by installed_rank;"

FAILED=$(psql_run -tAc "select count(*) from flyway_schema_history where not success;")

if [ "$FAILED" = "0" ]; then
  echo
  echo "No failed migrations."
  echo
  echo "If the API is still restarting, the log will say why. The two messages worth"
  echo "looking for are:"
  echo
  echo "  Migration checksum mismatch for migration N"
  echo "      A file was edited after it was applied. Put the file back the way it was"
  echo "      applied and add a new migration instead — do not delete the history row."
  echo "      The current file is V9; see V10 for how the same fix was done properly."
  echo
  echo "  anything else"
  echo "      ./scripts/why-is-the-api-down.sh prints the last 50 log lines."
  exit 0
fi

echo
read -r -p "Delete the $FAILED failed row(s) and re-run those migrations? [y/N] " reply
case "$reply" in
  [yY]*) ;;
  *) echo "Nothing changed."; exit 0 ;;
esac

psql_run -c "delete from flyway_schema_history where not success;"

echo
echo "Removed. Restart the API so the migrations run again:"
echo "  docker compose -f infrastructure/docker/docker-compose.yml up -d --build api"
echo
echo "Then watch it come up:"
echo "  docker logs -f ngo-api"
