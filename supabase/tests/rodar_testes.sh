#!/usr/bin/env bash
# Sobe um Postgres temporário, aplica as migrations em ordem e roda os testes.
# Uso: supabase/tests/rodar_testes.sh   (precisa de PostgreSQL 15+ instalado)
set -euo pipefail
AQUI="$(cd "$(dirname "$0")" && pwd)"
MIGRATIONS="$AQUI/../migrations"
PG_BIN="${PG_BIN:-$(dirname "$(command -v initdb 2>/dev/null || ls /usr/lib/postgresql/*/bin/initdb | tail -1)")}"
TMP="$(mktemp -d)"
PORTA="${PORTA:-54329}"
trap '"$PG_BIN/pg_ctl" -D "$TMP/dados" stop -m fast >/dev/null 2>&1 || true; rm -rf "$TMP"' EXIT

USUARIO="$(id -un)"
if [ "$USUARIO" = "root" ]; then
  chown -R postgres "$TMP"; COMO=(runuser -u postgres --)
else
  COMO=()
fi
"${COMO[@]}" "$PG_BIN/initdb" -D "$TMP/dados" -U postgres -A trust >/dev/null
"${COMO[@]}" "$PG_BIN/pg_ctl" -D "$TMP/dados" -o "-p $PORTA -k $TMP -c listen_addresses=''" -l "$TMP/log" -w start >/dev/null

PSQL=(psql -h "$TMP" -p "$PORTA" -U postgres -d postgres -v ON_ERROR_STOP=1 -q)
"${PSQL[@]}" -f "$AQUI/00_simula_supabase.sql"
for arquivo in "$MIGRATIONS"/*.sql; do
  echo "aplicando $(basename "$arquivo")"
  "${PSQL[@]}" -f "$arquivo"
done
"${PSQL[@]}" -f "$AQUI/10_testes.sql"
