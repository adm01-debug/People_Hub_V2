#!/usr/bin/env bash
# QA helper: confirma que a pesquisa de Clima criada via UI gravou
# `end_date = current_date + 1` (sem shift de fuso UTC-3).
#
# Uso:
#   1. Crie uma pesquisa em /clima com Nome iniciando em "QA fuso amanhã".
#   2. Rode:  bash scripts/qa-clima-end-date.sh
#   3. Confira a saída: ✅ se end_date = amanhã, ❌ caso contrário.
#
# Requisitos: psql disponível e variáveis PG* setadas
# (Lovable Cloud → Settings → "Read database" em Always allow).

set -euo pipefail

if [ -z "${PGHOST:-}" ]; then
  echo "❌ PGHOST não está definido. Habilite 'Read database' em Lovable Cloud → Settings."
  exit 1
fi

NAME_PREFIX="${1:-QA fuso amanhã}"

echo "🔎 Buscando última pesquisa com nome iniciando em \"${NAME_PREFIX}\"..."
echo

ROW=$(psql -At -F '|' -c "
  select
    id,
    name,
    start_date::text,
    end_date::text,
    (current_date + 1)::text as expected_end,
    (end_date = current_date + 1) as matches_tomorrow,
    created_at::text
  from public.climate_surveys
  where name ilike '${NAME_PREFIX}%'
  order by created_at desc
  limit 1;
")

if [ -z "$ROW" ]; then
  echo "❌ Nenhuma pesquisa encontrada com prefixo \"${NAME_PREFIX}\"."
  echo "   Crie uma em /clima primeiro e tente novamente."
  exit 2
fi

IFS='|' read -r ID NAME START_DATE END_DATE EXPECTED MATCHES CREATED_AT <<< "$ROW"

echo "📋 Pesquisa encontrada:"
echo "   id          : $ID"
echo "   name        : $NAME"
echo "   start_date  : $START_DATE"
echo "   end_date    : $END_DATE"
echo "   expected    : $EXPECTED  (current_date + 1)"
echo "   created_at  : $CREATED_AT"
echo

if [ "$MATCHES" = "t" ]; then
  echo "✅ end_date == amanhã. Pipeline preserva data sem shift de fuso."
  exit 0
else
  echo "❌ end_date NÃO bate com amanhã."
  echo "   Investigue: src/components/clima/SurveyForm.tsx (toLocalDateString)"
  echo "   ou         src/lib/dates.ts (parseLocalDate / formatLocalDateBR)."
  exit 3
fi
