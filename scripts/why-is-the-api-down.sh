#!/usr/bin/env bash
#
# Show why the API container will not stay up.
#
# The API has `restart: unless-stopped`, so a failed start is not a crash you
# see once — docker restarts it, it fails again, and `docker compose ps` reports
# a container that is "Up 1 second" on a two-minute-old image. The health
# endpoint then refuses the connection because nothing is listening.
#
# This prints the last fifty lines of its log, which contain the exception, and
# the failed migration if there is one. Read that before changing anything.
set -euo pipefail

CONTAINER="${1:-ngo-api}"

echo "=== ps ==="
docker compose -f infrastructure/docker/docker-compose.yml ps 2>/dev/null || true

echo
echo "=== last 50 log lines from ${CONTAINER} ==="
docker logs "$CONTAINER" --tail 50 2>&1 || {
  echo "No container named ${CONTAINER}. Pass a name: $0 <container>" >&2
  exit 1
}

echo
echo "=== migrations in flyway_schema_history ==="
# The two failures that stop a start read differently and need different fixes:
#   success = f   a statement failed part-way; the row must be deleted
#   checksum mismatch   a file was edited after it was applied; the file must be
#                       restored and a new migration written instead
# Printing the whole table distinguishes them in one look.
# Flyway marks a migration as failed rather than rolling it back. Until that row
# is removed, every subsequent start aborts with "Validate failed: Detected
# failed migration" — which is why repairing is a documented command rather than
# a thing to discover from a stack trace.
docker exec ngo-postgres psql -U ngo_app -d ngo_platform -c \
  "select installed_rank, version, description, success, checksum
     from flyway_schema_history
    order by installed_rank;" 2>/dev/null ||
  echo "(could not query — is ngo-postgres running?)"

echo
echo "Reading the table:"
echo "  success = f                    -> ./scripts/repair-failed-migration.sh"
echo "  a gap, or a version missing    -> the migration did not run; check the log above"
echo "  all success, but the API still restarts"
echo "                                 -> "checksum mismatch" in the log means a file was"
echo "                                    edited after it was applied. Restore the file and"
echo "                                    add a new migration; do not delete the row."
