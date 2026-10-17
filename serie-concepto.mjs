// Serie de variantes del outlier «El concepto del día» (2026-10-17): publica UNA variante al día,
// en orden v1→v5, en Instagram y TikTok. Lo lanzan serie-concepto.yml (nube, 10:00 Madrid) y la
// tarea local `blucop-serie-concepto` (Mac, 10:00); el estado común vive en ig_engine_kv
// (clave `serie_concepto`), así que si una máquina ya publicó hoy la otra no hace nada.
//
//   node serie-concepto.mjs            → publica la siguiente variante si hoy no se ha publicado
//   SERIE_ENSAYO=1 node serie-concepto.mjs → dice cuál tocaría y comprueba los ficheros; no publica
//   node serie-concepto.mjs subir      → sube las carpetas locales al bucket (para la nube)
//
// Las carpetas se llaman `especial-concepto-<id>` (sin fecha delante) a propósito: el candado de
// mediodía mira las carpetas que empiezan por la fecha y no debe confundirlas con el post del día.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { RAIZ, URL_SUPABASE, hoyMadrid, claveServicio, kvLeer, kvGuardar } from './lib/util.mjs';

const ORDEN = ['v1-guardia-civil', 'v2-territorio', 'v3-de-servicio-o-no', 'v4-quienes-son-fcs', 'v5-mision-ce104'];
const FICHEROS = ['reel.mp4', 'meta.json', 'caption.txt'];
const PREFIJO_BUCKET = 'serie-concepto';
const carpetaDe = id => path.join(RAIZ, 'cola', `especial-concepto-${id}`);
const ensayo = !!process.env.SERIE_ENSAYO;

async function subirTodo() {
  const k = await claveServicio();
  for (const id of ORDEN) for (const f of FICHEROS) {
    const res = await fetch(`${URL_SUPABASE}/storage/v1/object/ig-posts/${PREFIJO_BUCKET}/${id}/${f}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${k}`, 'Content-Type': f.endsWith('.mp4') ? 'video/mp4' : 'text/plain', 'x-upsert': 'true' },
      body: readFileSync(path.join(carpetaDe(id), f)),
    });
    if (!res.ok) throw new Error(`subir ${id}/${f}: ${res.status} ${await res.text()}`);
    console.log(`subido ${id}/${f}`);
  }
}

// En la nube cola/ está vacía: se baja del bucket público.
async function asegurarCarpeta(id) {
  const dir = carpetaDe(id);
  mkdirSync(dir, { recursive: true });
  for (const f of FICHEROS) {
    if (existsSync(path.join(dir, f))) continue;
    const res = await fetch(`${URL_SUPABASE}/storage/v1/object/public/ig-posts/${PREFIJO_BUCKET}/${id}/${f}`);
    if (!res.ok) throw new Error(`bajar ${id}/${f}: ${res.status}`);
    writeFileSync(path.join(dir, f), Buffer.from(await res.arrayBuffer()));
  }
  return dir;
}

if (process.argv[2] === 'subir') { await subirTodo(); process.exit(0); }

const hoy = hoyMadrid();
const estado = (await kvLeer('serie_concepto')) ?? { hechas: {} };
const deHoy = Object.entries(estado.hechas).find(([, v]) => v.fecha === hoy);
if (deHoy && deHoy[1].ig && deHoy[1].tiktok) { console.log(`Hoy ya se publicó ${deHoy[0]}. Nada que hacer.`); process.exit(0); }

// Si hoy quedó a medias (IG sí y TikTok no, o al revés), se remata esa misma; si no, la siguiente.
const id = deHoy ? deHoy[0] : ORDEN.find(i => !estado.hechas[i]);
if (!id) { console.log('Serie terminada: las 5 variantes están publicadas.'); process.exit(0); }

const dir = await asegurarCarpeta(id);
const meta = JSON.parse(readFileSync(path.join(dir, 'meta.json'), 'utf8'));
console.log(`Toca ${id} (${meta.formato}, ${meta.video})`);
if (ensayo) { console.log('ENSAYO: no se publica ni se toca el estado.'); process.exit(0); }

const reg = estado.hechas[id] ?? { fecha: hoy };
// Reserva antes de publicar: la otra máquina verá la fecha de hoy y no empezará otra variante.
estado.hechas[id] = reg;
await kvGuardar('serie_concepto', estado);

const correr = (args, env = {}) => spawnSync('node', args, { cwd: RAIZ, stdio: 'inherit', env: { ...process.env, ...env } }).status;

if (!reg.ig) {
  if (correr(['publicar.mjs', dir]) !== 0) { console.error('⚠️  Instagram falló.'); process.exitCode = 1; }
  else { reg.ig = new Date().toISOString(); await kvGuardar('serie_concepto', estado); }
}
if (!reg.tiktok) {
  if (correr(['publicar-tiktok.mjs', dir], { TIKTOK_FORZAR: '1', TIKTOK_FRANJA: 'especial' }) !== 0) { console.error('⚠️  TikTok falló.'); process.exitCode = 1; }
  else { reg.tiktok = new Date().toISOString(); await kvGuardar('serie_concepto', estado); }
}
console.log(`${id}: Instagram ${reg.ig ? '✓' : '✗'} · TikTok ${reg.tiktok ? '✓' : '✗'}`);
