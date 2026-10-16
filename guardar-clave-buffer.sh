#!/usr/bin/env bash
# Pide la clave de API de Buffer (sin mostrarla), comprueba con Buffer que vale y que ve el
# canal de TikTok, y SOLO ENTONCES la guarda como secreto BUFFER_API_KEY del repo de GitHub
# y en ~/.zshenv. Si la clave no vale, no guarda nada y deja volver a pegarla.
#   ./guardar-clave-buffer.sh
set -e
cd "$(dirname "$0")"

comprobar() {
  BUFFER_API_KEY="$1" node --input-type=module -e '
const q = async (query, variables = {}) => {
  const r = await fetch("https://api.buffer.com", { method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.BUFFER_API_KEY}` },
    body: JSON.stringify({ query, variables }) });
  const j = await r.json(); if (j.errors) throw new Error(j.errors[0]?.message ?? JSON.stringify(j.errors)); return j.data;
};
try {
  const { account } = await q("{ account { organizations { id } } }");
  let tk = null;
  for (const o of account.organizations) {
    const { channels } = await q("query($o: OrganizationId!) { channels(input: { organizationId: $o }) { id service name isDisconnected } }", { o: o.id });
    for (const c of channels) console.log(`   canal: ${c.service} · ${c.name}${c.isDisconnected ? " (DESCONECTADO)" : ""}`);
    tk ??= channels.find(c => c.service === "tiktok" && !c.isDisconnected);
  }
  if (!tk) { console.log("⚠️ La clave vale, pero no veo ningún TikTok conectado en Buffer."); process.exit(3); }
  console.log(`   TikTok «${tk.name}» conectado.`);
} catch (e) { console.log(`✗ Buffer no acepta esa clave (${e.message}).`); process.exit(2); }
'
}

while true; do
  echo "Pega la clave de API de Buffer y pulsa Intro (no se verá al pegarla):"
  read -rs CLAVE
  echo
  # Fuera espacios y saltos de línea que se cuelan al copiar.
  CLAVE=$(printf '%s' "$CLAVE" | tr -d '[:space:]')
  [ -z "$CLAVE" ] && { echo "No has pegado nada."; continue; }
  echo "→ Comprobando con Buffer… (${#CLAVE} caracteres)"
  set +e; comprobar "$CLAVE"; COD=$?; set -e
  [ "$COD" -eq 0 ] && break
  [ "$COD" -eq 3 ] && break
  echo "   Copia la clave otra vez con el botón de copiar de Buffer y vuelve a pegarla."
  echo
done

echo "→ Guardando el secreto en GitHub…"
printf '%s' "$CLAVE" | gh secret set BUFFER_API_KEY -R crusherwtf/blucop-ig-engine

echo "→ Guardando en ~/.zshenv (para el Mac)…"
touch ~/.zshenv
grep -v '^export BUFFER_API_KEY=' ~/.zshenv > ~/.zshenv.tmp || true
printf 'export BUFFER_API_KEY=%s\n' "$CLAVE" >> ~/.zshenv.tmp
mv ~/.zshenv.tmp ~/.zshenv
echo "✓ Todo listo."
