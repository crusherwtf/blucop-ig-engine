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
TIPO_FORZADO=""
if [ "${1:-}" = "tarde" ]; then
  FRANJA="tarde"
  if [ -n "${2:-}" ]; then
    set -- "$2"      # tipo forzado: generar.mjs recibe el tipo, no el pseudo-tipo
    TIPO_FORZADO=1
  fi
elif [ "${1:-}" = "tiktok" ]; then
  FRANJA="tiktok"    # franja de mañana SOLO para TikTok (desde 2026-10-16), ver abajo
  set --
fi
# Radar (radar/decidir.mjs): generar.mjs lee la decisión del día de la franja RADAR_FRANJA.
# Con un tipo forzado a mano no se exporta: lo que se pide a mano manda. La franja de mañana
# la gestiona reel_solo_tiktok (más abajo), y el concepto, serie-concepto.mjs.
if [ "$FRANJA" = "tarde" ]; then
  if [ -z "$TIPO_FORZADO" ]; then export RADAR_FRANJA=tarde; fi
elif [ "$FRANJA" != "tiktok" ]; then
  if [ $# -eq 0 ] || [ "${1:-}" = "auto" ]; then export RADAR_FRANJA=mediodia; fi
fi
# Nombre de la franja en el registro de TikTok (mañana / mediodía / tarde).
FRANJA_TT=${FRANJA:-mediodia}
[ "$FRANJA" = "tiktok" ] && FRANJA_TT=manana

# ── TikTok ─────────────────────────────────────────────────────────────────
# Desde el 2026-10-16 (decisión del usuario) TikTok lleva solo reels de PREGUNTAS y PSICOS,
# 3 al día (mañana, mediodía y tarde) y sin repetir nada: todo sale de los mismos bancos que
# Instagram, que marcan lo usado en el estado (usadas_preguntas, usadas_psicos…).
#  · mediodía y tarde: la misma pieza que Instagram si es un reel de preguntas; si no
#    (carrusel o anuncio: publicar-tiktok.mjs sale con 4) o si TikTok falla, un reel nuevo
#    solo para TikTok.
#  · mañana: un reel solo para TikTok (tiktok-manana.yml → ./motor.sh tiktok).
#  · rescate: si Instagram ya estaba hecho en la franja (lo hizo la otra máquina) pero TikTok
#    no, también va un reel solo para TikTok (lo comprueba lib/candado-tiktok.mjs).
# Nada de esto cambia el código de salida del motor: TikTok es un extra.
# Con TIKTOK_ENSAYO=1 todo es ensayo y el reel extra no gasta contenido del estado.

# Reel SOLO para TikTok: psico o trampa (bancos grandes; el duelo tiene 49 parejas y se
# reservaría para Instagram). Mañana y mediodía alternan al revés para no repetir tipo el
# mismo día; si generar uno falla, se prueba el otro. Carpeta con sufijo -tiktok para que no
# choque con la de Instagram del mismo tipo y día.
reel_solo_tiktok() {
  local DIA=$(( $(date +%s) / 86400 ))
  local A=reel_psico B=reel_trampa
  if [ $(( DIA % 2 )) -eq 1 ]; then A=reel_trampa; B=reel_psico; fi
  if [ "$1" = "manana" ]; then local X=$A; A=$B; B=$X; fi
  local T EXTRA
  # Radar: solo la franja de mañana, y solo en el primer intento (si falla, el segundo va sin radar).
  local RAD_FRANJA="" RAD_SOBRE="" RAD_SIN=""
  if [ "$1" = "manana" ]; then RAD_FRANJA=manana_tiktok; RAD_SOBRE=1; fi
  for T in $A $B; do
    echo "TikTok ($1): genero un ${T} solo para TikTok…"
    EXTRA=$(RADAR_FRANJA=$RAD_FRANJA RADAR_SOBRE_FORZADO=$RAD_SOBRE IG_SIN_RADAR=$RAD_SIN IG_SUFIJO=-tiktok IG_NO_GUARDAR_ESTADO=${TIKTOK_ENSAYO:+1} node generar.mjs "$T")
    if [ $? -eq 0 ] && [ -n "$EXTRA" ]; then
      TIKTOK_FRANJA=$1 node publicar-tiktok.mjs "$EXTRA" || echo "⚠️  TikTok falló con el reel extra ($1)."
      return 0
    fi
    RAD_FRANJA=""; RAD_SOBRE=""; RAD_SIN=1   # el segundo intento va sin radar
  done
  echo "⚠️  No pude generar ningún reel para TikTok ($1)."
}

tiktok() {
  set +e
  TIKTOK_FRANJA=$FRANJA_TT node publicar-tiktok.mjs "$1"
  local C=$?
  if [ "$C" -eq 4 ]; then
    reel_solo_tiktok "$FRANJA_TT"
  elif [ "$C" -ne 0 ]; then
    echo "⚠️  TikTok falló con la pieza de Instagram; pruebo con un reel nuevo."
    reel_solo_tiktok "$FRANJA_TT"
  fi
  set -e
  return 0
}

# Franja de mañana: solo TikTok, Instagram no se toca.
if [ "$FRANJA" = "tiktok" ]; then
  if [ -z "$IG_DRY_RUN" ]; then
    set +e; node lib/candado-tiktok.mjs manana; YT=$?; set -e
    [ "$YT" -eq 0 ] && exit 0
  else
    export TIKTOK_ENSAYO=1
  fi
  set +e; reel_solo_tiktok manana; set -e
  exit 0
fi

# Candado compartido: si la franja de hoy ya está cubierta (la haya hecho quien la haya
# hecho), fuera. En modo ensayo no aplica: ahí no se publica, no hay nada que duplicar.
# Antes de salir se mira TikTok: si en esta franja aún no tiene su reel, se le hace uno.
if [ -z "$IG_DRY_RUN" ]; then
  set +e
  node lib/candado.mjs $FRANJA
  YA=$?
  if [ "$YA" -eq 0 ]; then
    node lib/candado-tiktok.mjs $FRANJA_TT
    [ $? -eq 1 ] && reel_solo_tiktok "$FRANJA_TT"
    exit 0
  fi
  set -e
fi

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
