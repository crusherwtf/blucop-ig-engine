// Candado de publicación por FRANJA: sale con 0 si la franja de hoy ya está cubierta.
// El registro vive en Supabase (ig_engine_kv), así que el candado es común a todas las
// máquinas: si publicó GitHub Actions, el Mac no vuelve a publicar, y al revés.
//
//   node lib/candado.mjs          → franja de mediodía (el post del día de siempre)
//   node lib/candado.mjs tarde    → franja de tarde (reel_psico, DÍAS ALTERNOS; antes motivación)
//   node lib/candado.mjs historia → historias del 26-S (stories, pista aparte)
//
// La cadencia "un día sí, un día no" del post de tarde vive AQUÍ y no en generar.mjs:
// así `node generar.mjs motivacion` sigue generando siempre (para probar), y en modo
// ensayo (IG_DRY_RUN, que se salta el candado) el runner de CI también genera siempre.
import { leerRegistro, hoyMadrid } from './util.mjs';
import { enCampania } from '../campania.mjs';

const franjaPedida = process.argv[2] === 'tarde' ? 'tarde'
  : process.argv[2] === 'historia' ? 'historia' : 'mediodia';
const esTarde = franjaPedida === 'tarde';

try {
  const hoy = hoyMadrid();
  if (esTarde && !enCampania(hoy)) {
    // Días alternos por número de día absoluto (par = toca): no depende del día de la
    // semana, así el post de tarde va rotando y no cae siempre sobre los mismos tipos.
    // EN CAMPAÑA (cuenta atrás al 26-S) la tarde es DIARIA: este filtro no aplica.
    const dias = Math.floor(Date.parse(hoy + 'T12:00:00Z') / 86400000);
    if (dias % 2 !== 0) {
      console.log(`Hoy (${hoy}) no toca post de tarde (días alternos). Nada que hacer.`);
      process.exit(0);
    }
  }
  // Historias: TRES por semana (lun/mié/vie) mientras dura la campaña del 26-S, y UNA
  // por semana (viernes) cuando ya ha pasado. El cron dispara los tres días siempre; el
  // recorte vive aquí por lo mismo que los días alternos de la tarde: así la cadencia es
  // la misma la lance quien la lance.
  if (franjaPedida === 'historia' && !enCampania(hoy)) {
    const esViernes = new Date(hoy + 'T12:00:00Z').getUTCDay() === 5;
    if (!esViernes) {
      console.log(`Hoy (${hoy}) no toca historia (fuera de campaña van solo los viernes). Nada que hacer.`);
      process.exit(0);
    }
  }
  const { publicaciones } = await leerRegistro();
  const deHoy = publicaciones.filter(p => String(p.carpeta ?? '').startsWith(hoy));
  // La franja se distingue por el tipo en el nombre de carpeta: la tarde es `-reel_psico`
  // (desde 2026-10-08; antes `-motivacion`), `-cuenta_atras` en campaña, y la historia `-historia_*`.
  // Cada pista tiene su propio candado: si la historia semanal contase como publicación
  // de mediodía, un jueves con historia se quedaría sin el post del día (y al revés).
  const franjaDe = p => {
    const c = String(p.carpeta ?? '');
    if (/-(motivacion|cuenta_atras|reel_psico)$/.test(c)) return 'tarde';
    if (/-historia_/.test(c)) return 'historia';
    return 'mediodia';
  };
  const ya = deHoy.some(p => franjaDe(p) === franjaPedida);
  if (ya) {
    console.log(`Ya hay publicación registrada hoy (${hoy}) en esta franja. Nada que hacer.`);
    process.exit(0);
  }
  process.exit(1); // 1 = vía libre, hay que publicar
} catch (e) {
  // Si no se puede consultar el registro, mejor seguir que quedarse sin post:
  // el peor caso es una publicación duplicada, no un día en blanco.
  console.error(`Aviso: no pude leer el registro (${e.message}). Sigo adelante.`);
  process.exit(1);
}
