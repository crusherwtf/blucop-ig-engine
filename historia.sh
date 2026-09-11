#!/usr/bin/env bash
# Historia SEMANAL de la campaña 26-S: recuerda que el examen oficial de Escala Básica
# se publica RESUELTO el mismo día del examen, en blucop.es/examenes.
# (bash, no zsh: los runners de GitHub Actions no traen zsh.)
#
# Va en su propia pista: ni ocupa el post de mediodía ni el de la tarde (lib/candado.mjs
# distingue las tres franjas por el nombre de la carpeta).
#
# Salida 0 = publicada (o ya estaba hecha hoy) · 2 = sin token · otro = error.
# OJO: las stories NO tienen respaldo por Zapier (el feed RSS solo publica en el feed).
set -e
cd "$(dirname "$0")"
source ~/.zshenv 2>/dev/null || true

echo "── BluCop IG · historia semanal · $(date '+%Y-%m-%d %H:%M') ──"

if [ -z "$IG_DRY_RUN" ]; then
  set +e
  node lib/candado.mjs historia
  YA=$?
  set -e
  [ "$YA" -eq 0 ] && exit 0
fi

CARPETA=$(node generar.mjs historia_examen)
echo "Generada: $CARPETA"

if [ -n "$IG_DRY_RUN" ]; then
  echo "DRY_RUN: no se publica. Ficheros en $CARPETA"
  exit 0
fi

node publicar.mjs "$CARPETA"
