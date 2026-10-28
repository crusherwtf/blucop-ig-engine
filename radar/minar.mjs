// Radar · paso 2: MINAR. Lee las piezas de 14 días de `radar_piezas`, puntúa, elige ganadoras y
// estrellas, las clasifica (IA si hay clave; si no, palabras clave) junto con TODAS las propias,
// agrega patrones y estadística propia por tipo, y deja el resultado en el kv `radar_patrones`.
//
//   node radar/minar.mjs               → datos reales
//   node radar/minar.mjs --demo        → solo filas fuente='demo'; nunca llama a la IA
//   node radar/minar.mjs --sin-ia      → clasifica por palabras clave aunque haya clave
//   node radar/minar.mjs --reclasificar → vuelve a clasificar también lo ya clasificado
import { kvGuardar, kvLeer, leerRegistro, hoyMadrid } from '../lib/util.mjs';
import { leerPiezas } from './lib/piezas.mjs';
import {
  puntuacionMercado, puntuacionPropia, esEstrella, esGanadora, mediana, media, redondear,
  hashtagsDe, patchPieza, tipoDeCarpeta,
} from './lib/comun.mjs';
import * as ia from './lib/ia.mjs';

const args = new Set(process.argv.slice(2));
const DEMO = args.has('--demo');
// Mercado: 90 días (las cuentas del nicho publican poco y sus grandes éxitos son de meses atrás;
// con 14 días el primer barrido real dejó 7 piezas). Propias: 14 días (lo que mide la Graph API).
const DIAS = 90;
const DIAS_PROPIAS = 14;
const usarIA = !DEMO && !args.has('--sin-ia') && ia.disponible();

// Ejecuta `fn` sobre `items` con concurrencia limitada.
async function enParalelo(items, fn, n = 6) {
  let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const it = items[i++]; await fn(it); } }));
}

const limitePropias = Date.now() - DIAS_PROPIAS * 86400000;
let piezas = (await leerPiezas({ dias: DIAS })).filter(p => (p.fuente === 'demo') === DEMO)
  .filter(p => !p.propia || !p.publicado_en || Date.parse(p.publicado_en) >= limitePropias);
console.log(`Radar · minar${DEMO ? ' (DEMO)' : ''}: ${piezas.length} piezas (mercado ${DIAS} d, propias ${DIAS_PROPIAS} d) · clasificación: ${usarIA ? 'IA (Haiku)' : 'palabras clave'}`);
if (!piezas.length) { console.log('Nada que minar (¿ha corrido explorar?). No toco radar_patrones.'); process.exit(0); }

// Seguidores propios: la captura más reciente de cada plataforma.
const segPropios = {};
for (const p of [...piezas].filter(p => p.propia).sort((a, b) => String(a.capturado_en).localeCompare(String(b.capturado_en)))) {
  if (p.seguidores_cuenta != null) segPropios[p.plataforma] = p.seguidores_cuenta;
}

// ── tipo_motor de las propias que no lo traen: cruce con los registros del motor ──
if (!DEMO) {
  const sinTipo = piezas.filter(p => p.propia && !p.tipo_motor);
  if (sinTipo.length) {
    const { publicaciones } = await leerRegistro();
    const tt = (await kvLeer('tiktok_registro')) ?? { publicaciones: [] };
    for (const p of sinTipo) {
      const reg = p.plataforma === 'instagram'
        ? publicaciones.find(r => r.media_id && String(r.media_id) === String(p.id_externo))
        : tt.publicaciones.find(r => (r.url && String(r.url).includes(String(p.id_externo))) || (p.url && r.url === p.url));
      const tipo = reg ? (reg.tipo ?? tipoDeCarpeta(reg.carpeta)) : null;
      if (tipo) { p.tipo_motor = tipo; await patchPieza(p.plataforma, p.id_externo, { tipo_motor: tipo }); }
    }
    console.log(`  tipo_motor inferido en ${sinTipo.length - piezas.filter(p => p.propia && !p.tipo_motor).length}/${sinTipo.length} propias`);
  }
}

// ── Puntuación ─────────────────────────────────────────────────────────────
const aActualizar = [];
for (const p of piezas) {
  const punt = redondear(p.propia ? puntuacionPropia(p, segPropios[p.plataforma]) : puntuacionMercado(p), 3);
  if (p.puntuacion == null || Math.abs(Number(p.puntuacion) - punt) > 0.005) aActualizar.push([p, punt]);
  p.puntuacion = punt;
}
await enParalelo(aActualizar, ([p, punt]) => patchPieza(p.plataforma, p.id_externo, { puntuacion: punt }));
console.log(`  puntuación actualizada en ${aActualizar.length} piezas`);

const mercado = piezas.filter(p => !p.propia);
const propias = piezas.filter(p => p.propia);
const ganadoras = mercado.filter(p => esGanadora(p, p.puntuacion)).sort((a, b) => b.puntuacion - a.puntuacion);
const estrellas = ganadoras.filter(p => esEstrella(p, p.puntuacion));

// ── Clasificación: ganadoras + todas las propias ──
// Lo ya clasificado no se repite, salvo que lo clasificaran las palabras clave y hoy haya IA:
// entonces se mejora (la ficha guarda `via`: 'ia' o 'palabras').
const objetivo = [...ganadoras, ...propias].filter(p => args.has('--reclasificar') || !p.clasificacion || (usarIA && p.clasificacion.via !== 'ia'));
if (objetivo.length) {
  const entrada = objetivo.map(p => ({ id_externo: p.id_externo, cuenta: p.cuenta, texto: p.texto, duracion_s: p.duracion_s, propia: p.propia }));
  const fichas = usarIA ? await ia.clasificarPiezas(entrada) : entrada.map(ia.clasificarPorPalabras);
  let deIA = 0;
  await enParalelo(objetivo.map((p, i) => [p, fichas[i]]), async ([p, f]) => {
    const { origen, id_externo, ...resto } = f;
    if (origen === 'ia') deIA++;
    const clasificacion = { ...resto, via: origen === 'ia' ? 'ia' : 'palabras' };
    p.clasificacion = clasificacion;
    await patchPieza(p.plataforma, p.id_externo, { clasificacion });
  });
  console.log(`  clasificadas ${objetivo.length} piezas (${deIA} con IA, ${objetivo.length - deIA} por palabras clave)`);
}

// ── Patrones del mercado ───────────────────────────────────────────────────
const totalPunt = ganadoras.reduce((s, p) => s + p.puntuacion, 0) || 1;
function agregar(clave, extra) {
  const m = new Map();
  for (const p of ganadoras) {
    const v = p.clasificacion?.[clave];
    if (!v) continue;
    const e = m.get(v) ?? { suma: 0, n: 0, piezas: [] };
    e.suma += p.puntuacion; e.n++; e.piezas.push(p);
    m.set(v, e);
  }
  return [...m.entries()].map(([v, e]) => ({ [clave]: v, peso: redondear(e.suma / totalPunt, 3), n: e.n, ...extra(e.piezas.sort((a, b) => b.puntuacion - a.puntuacion)) }))
    .sort((a, b) => b.peso - a.peso);
}
const patrones = {
  temas: agregar('tema', ps => ({ ejemplos: ps.slice(0, 3).map(p => p.url) })),
  ganchos: agregar('gancho_tipo', ps => ({ ejemplos: ps.slice(0, 3).map(p => p.clasificacion.gancho_texto).filter(Boolean) })),
  formatos: agregar('formato', () => ({})),
  ctas: agregar('cta', () => ({})),
  duracion_mediana_s: mediana(ganadoras.map(p => p.duracion_s).filter(Number.isFinite)),
};

// ── Propias ────────────────────────────────────────────────────────────────
const propiasIG = propias.filter(p => p.plataforma === 'instagram');
const porTipo = {};
for (const tipo of new Set(propiasIG.map(p => p.tipo_motor).filter(Boolean))) {
  const ps = propiasIG.filter(p => p.tipo_motor === tipo);
  porTipo[tipo] = {
    n: ps.length,
    puntos_media: redondear(media(ps.map(p => p.puntuacion)), 2),
    alcance_mediana: mediana(ps.map(p => p.alcance).filter(Number.isFinite)),
    vistas_mediana: mediana(ps.map(p => p.vistas).filter(Number.isFinite)),
  };
}
const ficha = p => ({ tipo: p.tipo_motor ?? null, plataforma: p.plataforma, url: p.url, puntos: redondear(p.puntuacion, 2), alcance: p.alcance ?? null });
const ordenadas = [...propias].sort((a, b) => b.puntuacion - a.puntuacion);
const propiasKV = {
  seguidores_ig: segPropios.instagram ?? null,
  seguidores_tt: segPropios.tiktok ?? null,
  por_tipo: porTipo,
  mejor: ordenadas.slice(0, 3).map(ficha),
  peor: ordenadas.slice(-3).reverse().map(ficha),
};

// ── Resumen corto ──────────────────────────────────────────────────────────
const pct = v => `${Math.round(v * 100)} %`;
const tipoTop = Object.entries(porTipo).sort((a, b) => b[1].puntos_media - a[1].puntos_media)[0];
const resumen_md = [
  `- **Mercado (${DIAS} d):** ${mercado.length} piezas vigiladas, ${ganadoras.length} ganadoras (${estrellas.length} ⭐).`,
  patrones.temas.some(t => t.tema !== 'otro') ? `- **Tema caliente:** ${patrones.temas.filter(t => t.tema !== 'otro').slice(0, 3).map(t => `${t.tema} (${pct(t.peso)})`).join(', ')}.` : null,
  patrones.ganchos.some(g => g.gancho_tipo !== 'otro') ? `- **Gancho que gana:** ${patrones.ganchos.filter(g => g.gancho_tipo !== 'otro').slice(0, 2).map(g => `${g.gancho_tipo} (${pct(g.peso)})`).join(', ')}.` : null,
  patrones.duracion_mediana_s ? `- **Duración mediana de las ganadoras:** ${Math.round(patrones.duracion_mediana_s)} s.` : null,
  tipoTop ? `- **Lo nuestro que mejor reparte:** ${tipoTop[0]} (${tipoTop[1].puntos_media} puntos de media en ${tipoTop[1].n} pieza/s).` : null,
].filter(Boolean).join('\n');

const resultado = {
  fecha: hoyMadrid(), ventana_dias: DIAS, ...(DEMO ? { demo: true } : {}),
  ganadoras: ganadoras.map(p => ({
    plataforma: p.plataforma, id_externo: p.id_externo, cuenta: p.cuenta, url: p.url, vistas: p.vistas, puntuacion: redondear(p.puntuacion, 2),
    estrella: esEstrella(p, p.puntuacion), clasificacion: p.clasificacion ?? null,
    texto: String(p.texto ?? '').slice(0, 200), hashtags: hashtagsDe(p.texto), duracion_s: p.duracion_s ?? null,
  })),
  patrones, propias: propiasKV, resumen_md,
};
await kvGuardar('radar_patrones', resultado);
console.log(`radar_patrones guardado${DEMO ? ' (demo)' : ''}.\n${resumen_md}`);
