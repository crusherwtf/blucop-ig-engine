// Candado de TikTok por FRANJA: sale con 0 si hoy ya hay reel de TikTok en esa franja (o si
// no aplica), y con 1 si falta. motor.sh lo usa para la franja de mañana (solo TikTok) y para
// rescatar TikTok cuando Instagram ya estaba hecho pero TikTok no (lo publicó la otra máquina
// sin clave, o falló Buffer).
//
//   node lib/candado-tiktok.mjs manana | mediodia | tarde
//
// El registro es `tiktok_registro` en ig_engine_kv; cada entrada lleva `franja` desde el
// 2026-10-16 (las anteriores y las piezas especiales no la llevan y no cuentan).
import { kvLeer, hoyMadrid, envDeZshenv } from './util.mjs';

const franja = ['manana', 'mediodia', 'tarde'].includes(process.argv[2]) ? process.argv[2] : 'mediodia';

// Sin clave en esta máquina no hay nada que hacer: generar un reel para no poder subirlo
// solo gastaría contenido del banco.
if (!envDeZshenv('BUFFER_API_KEY') && !envDeZshenv('UPLOAD_POST_API_KEY')) {
  console.log('TikTok: sin clave en esta máquina; no se comprueba la franja.');
  process.exit(0);
}

// Mismo criterio que lib/candado.mjs: un runner de tarde que llega por la mañana no publica.
const hora = Number(new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', hour: '2-digit', hour12: false }).format(new Date()));
if (franja === 'tarde' && hora < 14) process.exit(0);

try {
  const hoy = hoyMadrid();
  const { publicaciones } = (await kvLeer('tiktok_registro')) ?? { publicaciones: [] };
  const ya = publicaciones.some(p => p.franja === franja && String(p.cuando ?? '').length &&
    new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid' }).format(new Date(p.cuando)) === hoy);
  if (ya) { console.log(`TikTok: la franja ${franja} de hoy ya tiene su reel.`); process.exit(0); }
  console.log(`TikTok: a la franja ${franja} de hoy le falta su reel.`);
  process.exit(1);
} catch (e) {
  // Sin registro no se sabe; mejor no publicar a ciegas (un duplicado en TikTok se ve peor
  // que un hueco, y la franja siguiente sigue su curso).
  console.error(`Aviso: no pude leer el registro de TikTok (${e.message}).`);
  process.exit(0);
}
