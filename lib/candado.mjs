// Candado de publicación por FRANJA: sale con 0 si la franja de hoy ya está cubierta.
// El registro vive en Supabase (ig_engine_kv), así que el candado es común a todas las
// máquinas: si publicó GitHub Actions, el Mac no vuelve a publicar, y al revés.
//
//   node lib/candado.mjs         → franja de mediodía (el post del día de siempre)
//   node lib/candado.mjs tarde   → franja de tarde (reel de motivación, DÍAS ALTERNOS)
//
// La cadencia "un día sí, un día no" del post de tarde vive AQUÍ y no en generar.mjs:
// así `node generar.mjs motivacion` sigue generando siempre (para probar), y en modo
// ensayo (IG_DRY_RUN, que se salta el candado) el runner de CI también genera siempre.
import { leerRegistro, hoyMadrid } from './util.mjs';
import { enCampania } from '../campania.mjs';

const esTarde = process.argv[2] === 'tarde';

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
  const { publicaciones } = await leerRegistro();
  const deHoy = publicaciones.filter(p => String(p.carpeta ?? '').startsWith(hoy));
  // La franja se distingue por el tipo en el nombre de carpeta: la tarde es siempre
  // `-motivacion` (o `-cuenta_atras` en campaña). El candado de mediodía IGNORA esas
  // carpetas (y al revés): si no, una franja vería la publicación de la otra y se
  // creería ya hecha.
  const esMotivacion = p => /-(motivacion|cuenta_atras)$/.test(String(p.carpeta));
  const ya = esTarde ? deHoy.some(esMotivacion) : deHoy.some(p => !esMotivacion(p));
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
