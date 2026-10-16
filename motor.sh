#!/usr/bin/env bash
# Motor diario de Instagram de BluCop: genera el post del día y lo publica.
# (bash, no zsh: los runners de GitHub Actions no traen zsh instalado.)
# Corre igual en el Mac (scheduled task) que en GitHub Actions: todo el estado
# (token, contenido usado, registro de publicaciones) vive en Supabase.
#
# Salida 0 = publicado · 2 = sin token · 3 = reel no soportado por el feed · otro = error.
set -e
cd "$(dirname "$0")"
source ~/.zshenv 2>/dev/null || true

echo "── BluCop IG · $(date '+%Y-%m-%d %H:%M') ──"

# Franja: sin argumentos (o con un tipo) es el post de mediodía de siempre. Con `tarde`
# como primer argumento es el post de la tarde: DIARIO desde el 2026-10-10, reel_duelo en
# días pares y reel_numero en impares (lo decide generar.mjs con el pseudo-tipo `tarde`), o
# la cuenta atrás al 26-S mientras dura la campaña. El anti-duplicado por franja lo decide
# el candado. Un segundo argumento tras `tarde` fuerza el tipo (`./motor.sh tarde reel_numero`)
# manteniendo la franja `tarde` para el candado.
FRANJA=""
if [ "${1:-}" = "tarde" ]; then
  FRANJA="tarde"
  if [ -n "${2:-}" ]; then
    set -- "$2"      # tipo forzado: generar.mjs recibe el tipo, no el pseudo-tipo
  fi
fi

# Candado compartido: si la franja de hoy ya está cubierta (la haya hecho quien la haya
# hecho), fuera. En modo ensayo no aplica: ahí no se publica, no hay nada que duplicar.
if [ -z "$IG_DRY_RUN" ]; then
  set +e
  node lib/candado.mjs $FRANJA
  YA=$?
  set -e
  [ "$YA" -eq 0 ] && exit 0
fi

# TikTok: desde el 2026-10-16 (decisión del usuario) solo lleva reels de PREGUNTAS y PSICOS.
# publicar-tiktok.mjs sale con 4 si la pieza no lo es (carrusel test_5/repaso_tema, anuncio…).
# Entonces, si es la franja de mediodía, se genera un reel SOLO para TikTok (psico o trampa,
# alternos por día) para que TikTok tenga también su post de mediodía. Nada de esto cambia el
# código de salida del motor: TikTok es un extra, el candado sigue siendo el de Instagram.
# Con TIKTOK_ENSAYO=1 todo es ensayo y el reel extra no gasta contenido del estado.
tiktok() {
  set +e
  node publicar-tiktok.mjs "$1"
  local C=$?
  if [ "$C" -eq 4 ] && [ -z "$FRANJA" ]; then
    local EXTRA_TIPO=reel_psico
    [ $(( $(date +%s) / 86400 % 2 )) -eq 1 ] && EXTRA_TIPO=reel_trampa
    echo "TikTok: la pieza de hoy no es de preguntas; genero un ${EXTRA_TIPO} solo para TikTok…"
    local EXTRA
    EXTRA=$(IG_NO_GUARDAR_ESTADO=${TIKTOK_ENSAYO:+1} node generar.mjs "$EXTRA_TIPO")
    if [ $? -eq 0 ] && [ -n "$EXTRA" ]; then
      node publicar-tiktok.mjs "$EXTRA" || echo "⚠️  TikTok falló con el reel extra; Instagram no se ve afectado."
    else
      echo "⚠️  No pude generar el reel extra de TikTok."
    fi
  elif [ "$C" -ne 0 ] && [ "$C" -ne 4 ]; then
    echo "⚠️  TikTok falló; Instagram no se ve afectado."
  fi
  set -e
  return 0
}

CARPETA=$(node generar.mjs "$@")
echo "Generado: $CARPETA"

# Modo ensayo: genera y renderiza, pero no publica (se usa para probar el runner de CI).
if [ -n "$IG_DRY_RUN" ]; then
  echo "DRY_RUN: no se publica. Ficheros en $CARPETA"
  TIKTOK_ENSAYO=1 tiktok "$CARPETA"
  exit 0
fi

# Vía 1: API oficial de Instagram — carruseles completos y reels.
# OJO: tras un `if` fallido zsh pone $? a 0, así que hay que capturar el código
# ejecutando el comando fuera de la condición (si no, un fallo se lee como éxito).
set +e
node publicar.mjs "$CARPETA"
COD=$?
# TikTok (vía Buffer) pase lo que pase en Instagram; ver tiktok() arriba.
tiktok "$CARPETA"
set -e
[ "$COD" -eq 0 ] && exit 0

# Vía 2 (red de seguridad): feed RSS público → Zap "BluCop IG diario" publica en ≤15 min.
# Solo imagen simple: con un reel sale 3 y hay que subirlo a mano.
echo ""
echo "⚠️  La API falló (código $COD). Probando la red de seguridad del feed…"
set +e
node feed.mjs "$CARPETA"
CODFEED=$?
set -e
if [ "$CODFEED" -eq 0 ]; then
  echo ""
  echo "✓ En el feed. El Zap lo publica en @blucop_app en menos de 15 minutos."
  exit 0
fi

echo ""
echo "⚠️  NO SE HA PUBLICADO NADA (ni API ni feed)."
echo "    El post de hoy está listo en: $CARPETA"
exit $CODFEED
