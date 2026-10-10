#!/usr/bin/env bash
# HISTORIA DIARIA en vídeo (1080x1920, 10-15 s, con sonido) desde el 2026-10-11: pregunta,
# artículo literal, psico, dato, frase, cuenta atrás o especial según historias/calendario.json
# (la historia semanal del examen del 26-S ya no tiene sentido y se retiró).
# (bash, no zsh: los runners de GitHub Actions no traen zsh.)
#
# Va en su propia pista: ni ocupa el post de mediodía ni el de la tarde (lib/candado.mjs
# distingue las tres franjas por el nombre de la carpeta: `-h_*` es la historia).
#
# Salida 0 = publicada (o ya estaba hecha hoy) · 2 = sin token · otro = error.
# OJO: las stories NO tienen respaldo por Zapier (el feed RSS solo publica en el feed).
set -e
cd "$(dirname "$0")"
source ~/.zshenv 2>/dev/null || true

echo "── BluCop IG · historia diaria · $(date '+%Y-%m-%d %H:%M') ──"

if [ -z "$IG_DRY_RUN" ]; then
  set +e
  node lib/candado.mjs historia
  YA=$?
  set -e
  [ "$YA" -eq 0 ] && exit 0
fi

CARPETA=$(node generar-historia.mjs)
echo "Generada: $CARPETA"

if [ -n "$IG_DRY_RUN" ]; then
  echo "DRY_RUN: no se publica. Ficheros en $CARPETA"
  exit 0
fi

node publicar.mjs "$CARPETA"
