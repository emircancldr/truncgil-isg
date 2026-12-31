#!/usr/bin/env bash
# Load test environment: a separate copy of the API, PostgreSQL and SeaweedFS with the data of
# a large plant (5,000 users, 50,000 reports in a year; NFR-02).
#
#   infra/load/load.sh up      build, start and fill it (repeating it keeps the data)
#   infra/load/load.sh status  containers and row counts
#   infra/load/load.sh run     run the k6 scenarios; the result goes to infra/load/results
#   infra/load/load.sh down    delete it with all its data
#
# LOAD_VUS people (200) work for LOAD_DURATION (3m) after LOAD_WARM_UP (30s); at most 10 minutes
# in all, as access tokens end after 15.
# LOAD_USERS and LOAD_REPORTS make a smaller data set. The development database is not touched:
# project name, ports and volumes differ.
set -euo pipefail

here=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
env_file="$here/.env"

compose() {
  docker compose -p truncgil-isg-load --env-file "$env_file" \
    -f "$here/../docker-compose.yml" -f "$here/compose.yml" --profile app "$@"
}

sql() {
  # shellcheck disable=SC2016 # expanded inside the container
  compose exec -T postgres sh -c 'psql -X -q -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" "$@"' psql "$@"
}

# Passwords for this environment only; the file is ignored by Git.
write_env() {
  [ -f "$env_file" ] && return
  (
    umask 077
    cat > "$env_file" <<ENV
IMAGE_TAG=load
SPRING_PROFILES_ACTIVE=local,demo
POSTGRES_PASSWORD=$(openssl rand -hex 16)
S3_ACCESS_KEY=$(openssl rand -hex 8)
S3_SECRET_KEY=$(openssl rand -hex 16)
DEMO_PASSWORD=Load-$(openssl rand -hex 8)
POSTGRES_PORT=15432
S3_PORT=18333
SEAWEED_MASTER_PORT=19333
API_PORT=18080
ENV
  )
}

up() {
  write_env
  # The API is healthy only after the demo data has loaded; the seed builds on it.
  compose up -d --build --wait --wait-timeout 300 api
  if [ "$(sql -At -c "SELECT count(*) FROM app_user WHERE employee_no = 'yuk0001'")" = 0 ]; then
    echo "Loading test data..."
    sql -1 -v users="${LOAD_USERS:-5000}" -v reports="${LOAD_REPORTS:-50000}" -f - < "$here/seed.sql"
    sql -c 'VACUUM ANALYZE'
  fi
  status
}

status() {
  compose ps --format 'table {{.Service}}\t{{.Status}}'
  sql -c "
    SELECT (SELECT count(*) FROM app_user) AS users,
           (SELECT count(*) FROM hazard_report) AS reports,
           (SELECT count(*) FROM work_order) AS work_orders,
           (SELECT count(*) FROM work_order WHERE status NOT IN ('CLOSED', 'CANCELLED')) AS open,
           (SELECT count(*) FROM attachment) AS attachments,
           (SELECT count(*) FROM timeline_event) AS timeline,
           (SELECT count(*) FROM notification) AS notifications,
           pg_size_pretty(pg_database_size(current_database())) AS size"
}

run() {
  mkdir -p "$here/results"
  # The caller's user id, so the results belong to them on Linux too.
  compose run --rm --no-deps -T --user "$(id -u):$(id -g)" \
    -e LOAD_VUS -e LOAD_DURATION -e LOAD_WARM_UP k6 run --quiet /k6/main.js
}

down() {
  [ -f "$env_file" ] || { echo "Nothing to delete."; return; }
  compose down --volumes --remove-orphans
  rm -f "$env_file"
}

case "${1:-}" in
  up | status | run | down) "$1" ;;
  *)
    echo "usage: $0 up | status | run | down" >&2
    exit 2
    ;;
esac
