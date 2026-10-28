// Acceso a la tabla `radar_piezas` (Supabase) por REST. Lo comparten explorar/minar/decidir/informe.
import { URL_SUPABASE, claveServicio } from '../../lib/util.mjs';

// Columnas que mide el explorador. NO incluye `primera_captura` ni `clasificacion`
// (las rellena la base por defecto / minar.mjs): así un upsert nunca las machaca.
const COLUMNAS_MEDIDAS = [
  'plataforma', 'id_externo', 'cuenta', 'propia', 'url', 'texto', 'publicado_en', 'duracion_s',
  'vistas', 'likes', 'comentarios', 'compartidos', 'guardados', 'alcance', 'tiempo_medio_s',
  'seguidores_cuenta', 'fuente', 'tipo_motor', 'puntuacion', 'capturado_en',
];

async function cabeceras(extra = {}) {
  const k = await claveServicio();
  return { apikey: k, Authorization: `Bearer ${k}`, ...extra };
}

// Upsert por (plataforma, id_externo). Devuelve cuántas filas envió.
// PostgREST rellena con NULL las claves ausentes en un lote, y eso machacaría datos
// ya guardados (p. ej. `tipo_motor` o `alcance`); por eso se agrupa por conjunto de
// claves presentes: cada grupo solo toca las columnas que trae.
export async function upsertPiezas(filas) {
  const ahora = new Date().toISOString();
  const grupos = new Map();
  const vistos = new Set();
  for (const f of filas) {
    if (!f?.plataforma || f.id_externo == null || f.id_externo === '') continue;
    const clave = `${f.plataforma}|${f.id_externo}`;
    if (vistos.has(clave)) continue; // un mismo vídeo repetido en el lote rompería el ON CONFLICT
    vistos.add(clave);
    const fila = { capturado_en: ahora };
    for (const c of COLUMNAS_MEDIDAS) {
      if (f[c] !== undefined) fila[c] = c === 'id_externo' ? String(f[c]) : f[c];
    }
    const firma = Object.keys(fila).sort().join(',');
    if (!grupos.has(firma)) grupos.set(firma, []);
    grupos.get(firma).push(fila);
  }
  let enviadas = 0;
  for (const lote of grupos.values()) {
    for (let i = 0; i < lote.length; i += 200) {
      const trozo = lote.slice(i, i + 200);
      const res = await fetch(`${URL_SUPABASE}/rest/v1/radar_piezas?on_conflict=plataforma,id_externo`, {
        method: 'POST',
        headers: await cabeceras({ 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }),
        body: JSON.stringify(trozo),
      });
      if (!res.ok) throw new Error(`upsertPiezas ${res.status}: ${(await res.text()).slice(0, 300)}`);
      enviadas += trozo.length;
    }
  }
  return enviadas;
}

// Lee piezas capturadas/publicadas en los últimos `dias` días (por publicado_en).
// `propia`: true | false | undefined (todas). Devuelve filas completas.
export async function leerPiezas({ dias = 14, propia } = {}) {
  const desde = new Date(Date.now() - dias * 86400_000).toISOString();
  const filtros = [`publicado_en=gte.${encodeURIComponent(desde)}`, 'select=*', 'order=publicado_en.desc'];
  if (propia === true) filtros.push('propia=is.true');
  if (propia === false) filtros.push('propia=is.false');
  const salida = [];
  for (let desdeFila = 0; ; desdeFila += 1000) { // PostgREST corta en 1000 por petición
    const res = await fetch(`${URL_SUPABASE}/rest/v1/radar_piezas?${filtros.join('&')}`, {
      headers: await cabeceras({ Range: `${desdeFila}-${desdeFila + 999}`, 'Range-Unit': 'items' }),
    });
    if (!res.ok) throw new Error(`leerPiezas ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const trozo = await res.json();
    salida.push(...trozo);
    if (trozo.length < 1000) break;
  }
  return salida;
}
