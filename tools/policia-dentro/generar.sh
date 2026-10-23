#!/bin/zsh
# Ilustraciones de «La policía por dentro» (reel_dentro), gratis en local con mflux + Z-Image
# Turbo q4 (mismo método que la Sala de armas del Laboratorio de la web). ~2,5 min por imagen.
#   S=/tmp/dentro-img ./generar.sh
# Escenas sin texto, sin escudos ni insignias legibles y sin caras en detalle: es una ilustración
# genérica, no un retrato de la Policía. Si una sale rara, borrar su png y cambiar el seed/descripción.
export PATH="$HOME/.local/bin:$PATH"
S="${S:-/tmp/dentro-img}"; mkdir -p "$S"
DIR="$(cd "$(dirname "$0")" && pwd)"
OUT="$DIR/../../marca/policia-dentro"
SUFIJO="flat vector editorial illustration, no text, no letters, no logos, no badges, no emblems, faces simplified without detail, clean shapes, soft flat shading, deep navy, electric blue and warm grey palette, cinematic composition, vertical"
n=100
while IFS='|' read -r id desc; do
  [ -z "$id" ] && continue
  n=$((n+1))
  if [ ! -f "$S/$id.png" ]; then
    mflux-generate-z-image-turbo --model mflux-community/z-image-turbo-mflux-q4 --prompt "$desc, $SUFIJO" --width 768 --height 960 --steps 8 --seed $n --output "$S/$id.png" >> "$S/gen.log" 2>&1
  fi
  cwebp -quiet -q 84 "$S/$id.png" -o "$OUT/$id.webp"
  echo "$(date +%H:%M) $id" >> "$S/hechas.txt"
done < "$DIR/prompts.txt"
echo FIN >> "$S/hechas.txt"
