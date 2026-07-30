// Candado de "una publicación al día": sale con 0 si HOY ya se publicó algo.
// El registro vive en Supabase (ig_engine_kv), así que el candado es común a todas las
// máquinas: si publicó GitHub Actions, el Mac no vuelve a publicar, y al revés.
import { yaPublicadoHoy, hoyMadrid } from './util.mjs';

try {
  if (await yaPublicadoHoy()) {
    console.log(`Ya hay publicación registrada hoy (${hoyMadrid()}). Nada que hacer.`);
    process.exit(0);
  }
  process.exit(1); // 1 = vía libre, hay que publicar
} catch (e) {
  // Si no se puede consultar el registro, mejor seguir que quedarse sin post:
  // el peor caso es una publicación duplicada, no un día en blanco.
  console.error(`Aviso: no pude leer el registro (${e.message}). Sigo adelante.`);
  process.exit(1);
}
