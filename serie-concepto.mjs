// «El concepto del día»: UN reel al día en Instagram y TikTok, en su propia franja.
//
// Historia: el 17-oct-2026 el detector de outliers vio que esta serie (de origen desconocido,
// no la publicaba el motor) era la que más repartía de la cuenta: mediana de alcance ~130
// frente a 30-60 del resto. Se probaron 5 variantes del 18 al 22-oct (416, 480, 483, 133 y 120
// de alcance) y el 23-oct pasó a generarse aquí cada día con `generar.mjs reel_concepto`, que
// tira del banco `conceptos.json` (citas literales del BOE).
//
// Lo lanzan serie-concepto.yml (nube) y la tarea local `blucop-serie-concepto` (Mac); el estado
// común vive en ig_engine_kv (clave `concepto_diario`), así que si una máquina ya publicó hoy la
// otra no hace nada, y si una se quedó a medias (IG sí, TikTok no) la otra lo remata.
//
//   node serie-concepto.mjs                 → genera y publica el concepto de hoy si falta
//   SERIE_ENSAYO=1 node serie-concepto.mjs  → genera el reel sin publicar ni tocar el estado
//
// La carpeta se llama `concepto-<fecha>` (sin la fecha delante) a propósito: el candado de
// mediodía mira las carpetas que empiezan por la fecha y no debe confundirla con el post del día.
import { existsSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { RAIZ, hoyMadrid, kvLeer, kvGuardar } from './lib/util.mjs';

const ensayo = !!process.env.SERIE_ENSAYO;
const hoy = hoyMadrid();
const nombre = `concepto-${hoy}`;
const dir = path.join(RAIZ, 'cola', nombre);

const estado = (await kvLeer('concepto_diario')) ?? { dias: {} };
const reg = estado.dias[hoy] ?? {};
if (reg.ig && reg.tiktok) { console.log(`Hoy ya se publicó ${nombre}. Nada que hacer.`); process.exit(0); }

const correr = (args, env = {}) => spawnSync('node', args, { cwd: RAIZ, stdio: 'inherit', env: { ...process.env, ...env } }).status;

// Si la otra máquina reservó el día pero el reel no está aquí (p. ej. lo generó la nube y
// el Mac remata TikTok), se vuelve a renderizar EL MISMO concepto (IG_CONCEPTO_ID) sin
// tocar el estado, para que el banco no avance dos veces.
if (!existsSync(path.join(dir, 'reel.mp4'))) {
  const env = { IG_CARPETA: nombre, RADAR_FRANJA: 'concepto', RADAR_SOBRE_FORZADO: '1' };   // el radar puede elegir el id y el gancho
  if (ensayo || reg.concepto) env.IG_NO_GUARDAR_ESTADO = '1';
  if (reg.concepto) env.IG_CONCEPTO_ID = reg.concepto;
  if (correr(['generar.mjs', 'reel_concepto', hoy], env) !== 0) { console.error('⚠️  No se pudo generar el reel.'); process.exit(1); }
}
const meta = JSON.parse(readFileSync(path.join(dir, 'meta.json'), 'utf8'));
console.log(`Concepto de hoy: ${meta.concepto}`);
if (ensayo) { console.log(`ENSAYO: reel en cola/${nombre}; no se publica ni se toca el estado.`); process.exit(0); }

// Reserva antes de publicar: la otra máquina verá el día reservado y no generará otro concepto.
reg.concepto = meta.concepto;
estado.dias = Object.fromEntries(Object.entries({ ...estado.dias, [hoy]: reg }).sort().slice(-60));
await kvGuardar('concepto_diario', estado);

if (!reg.ig) {
  if (correr(['publicar.mjs', dir]) !== 0) { console.error('⚠️  Instagram falló.'); process.exitCode = 1; }
  else { reg.ig = new Date().toISOString(); await kvGuardar('concepto_diario', estado); }
}
if (!reg.tiktok) {
  if (correr(['publicar-tiktok.mjs', dir], { TIKTOK_FRANJA: 'concepto' }) !== 0) { console.error('⚠️  TikTok falló.'); process.exitCode = 1; }
  else { reg.tiktok = new Date().toISOString(); await kvGuardar('concepto_diario', estado); }
}
console.log(`${nombre}: Instagram ${reg.ig ? '✓' : '✗'} · TikTok ${reg.tiktok ? '✓' : '✗'}`);
