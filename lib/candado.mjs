// Candado de publicación por FRANJA: sale con 0 si la franja de hoy ya está cubierta.
// El registro vive en Supabase (ig_engine_kv), así que el candado es común a todas las
// máquinas: si publicó GitHub Actions, el Mac no vuelve a publicar, y al revés.
//
//   node lib/candado.mjs          → franja de mediodía (el post del día de siempre)
//   node lib/candado.mjs tarde    → franja de tarde (DIARIA desde 2026-10-10: reel_duelo / reel_numero alternos)
//   node lib/candado.mjs historia → historia diaria en vídeo (stories, pista aparte)
//
// La franja de tarde es DIARIA desde el 2026-10-10 (antes, días alternos). Qué reel toca
// (duelo o número) lo decide generar.mjs por paridad del día; aquí solo se evita el duplicado.
import { leerRegistro, hoyMadrid } from './util.mjs';

const franjaPedida = process.argv[2] === 'tarde' ? 'tarde'
  : process.argv[2] === 'historia' ? 'historia' : 'mediodia';

try {
  const hoy = hoyMadrid();
  // GitHub dispara el cron de tarde (19:15 UTC) con horas de retraso: el 10-oct llegó a las
  // 00:31 de Madrid, generó el reel del día 11 y dejó la tarde del 11 sin hueco. Antes de las
  // 14:00 de Madrid la franja de tarde no publica: ese runner llega tarde, que lo deje.
  const horaMadrid = Number(new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', hour: '2-digit', hour12: false }).format(new Date()));
  if (franjaPedida === 'tarde' && horaMadrid < 14) {
    console.log(`Son las ${horaMadrid} h en Madrid: la franja de tarde no publica por la mañana (runner retrasado). Nada que hacer.`);
    process.exit(0);
  }
  // Historias: DIARIAS (vídeo, desde el 2026-10-11; historia-diaria.yml). Antes eran 3 por
  // semana en campaña y los viernes fuera de ella; esa regla se retiró.
  const { publicaciones } = await leerRegistro();
  const deHoy = publicaciones.filter(p => String(p.carpeta ?? '').startsWith(hoy));
  // La franja se distingue por el tipo en el nombre de carpeta: la tarde es `-reel_duelo` o
  // `-reel_numero` (desde 2026-10-10; antes `-motivacion`), `-cuenta_atras` en campaña, y la historia `-historia_*` / `-h_*`.
  // Cada pista tiene su propio candado: si la historia semanal contase como publicación
  // de mediodía, un jueves con historia se quedaría sin el post del día (y al revés).
  const franjaDe = p => {
    const c = String(p.carpeta ?? '');
    if (/-(historia_|h_)/.test(c)) return 'historia';          // primero: '-h_cuenta_atras' no es la cuenta atrás de la tarde
    // OJO: `-reel_psico` YA NO es de tarde: desde el 2026-10-10 es el reel del jueves a mediodía.
    if (/-(motivacion|cuenta_atras|reel_duelo|reel_numero|tarde)$/.test(c)) return 'tarde';   // `-tarde`: tipo del radar ajeno a la tarde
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
