// Radar · paso 3: DECIDIR qué publica el motor mañana (o hoy con --hoy), franja a franja.
//   node radar/decidir.mjs            → decisión para MAÑANA
//   node radar/decidir.mjs --hoy      → decisión para HOY (el motor la lee si fecha === hoy)
//   node radar/decidir.mjs --demo     → igual, sin IA y sin tocar dudas.json (la decisión lleva demo:true y el motor la ignora)
//   node radar/decidir.mjs --sin-guardar → decide e imprime, sin escribir kv ni dudas.json
//
// Ponderación por franja (cada tipo permitido por radar/config.json):
//   puntuación = factor_propio × (1 + 4 × calor_del_tema) × penalización_por_repetir × ruido pequeño
//     · factor_propio: lo que reparte NUESTRO tipo (puntos medios) frente a la media; 0,5–2; sin datos = 1.
//     · calor_del_tema: peso (en `radar_patrones`) de los temas de mercado que se traducen a ese tipo.
//     · repetir: ×0,4 si es el mismo tipo que ayer en la misma franja (salvo reel_concepto); y un tipo
//       que ya ha elegido otra franja de este mismo día queda fuera (si hay otro posible).
// Después elige el id concreto del banco (el más afín al tema caliente que no esté usado), el gancho
// (IA; si no, copys.mjs) y los 5 hashtags. Guarda kv `radar_decision` y `radar_historial` (máx. 60).
import { kvLeer, kvGuardar, leerEstado, hoyMadrid, rngConSemilla, elegir } from '../lib/util.mjs';
import { GANCHOS, HASHTAGS } from '../copys.mjs';
import {
  cargarConfig, FRANJAS, TEMA_A_TIPOS, BANCO_POR_TIPO, TIPOS_CON_GANCHO, leerBanco, redondear, media,
  sinTildes, tokens, sumarDias, publicadoEn,
} from './lib/comun.mjs';
import * as ia from './lib/ia.mjs';
import { borradorDuda } from './lib/borrador.mjs';

const args = new Set(process.argv.slice(2));
const DEMO = args.has('--demo');
const HOY = args.has('--hoy');
const SIN_GUARDAR = args.has('--sin-guardar');   // ensayo: no escribe kv ni dudas.json
const usarIA = (!DEMO || args.has('--ia')) && ia.disponible();   // --ia: fuerza la IA también en demo (solo pruebas)

const hoy = hoyMadrid();
const fecha = HOY ? hoy : sumarDias(hoy, 1);
const ayer = sumarDias(fecha, -1);
const config = cargarConfig();
const pct = v => `${Math.round(v * 100)} %`;
const raiz = t => t.slice(0, 5);   // «grabar» ~ «grabarse»; barato y suficiente para afinidad

const patrones = await kvLeer('radar_patrones');
if (!patrones) { console.log('Sin radar_patrones (¿ha corrido minar?). No decido nada: el motor sigue con su calendario.'); process.exit(0); }
if (patrones.demo && !DEMO) { console.log('radar_patrones es de demostración; sin --demo no decido nada.'); process.exit(0); }

const estado = await leerEstado();
const historialPrevio = ((await kvLeer('radar_historial')) ?? []).filter(h => !!h.demo === DEMO || DEMO);
const publicadoAyer = await publicadoEn(ayer).catch(() => ({}));

// ── Calor por tema y por tipo ──────────────────────────────────────────────
const pesoTema = Object.fromEntries((patrones.patrones?.temas ?? []).map(t => [t.tema, t.peso]));
const calorTipo = {};
for (const [tema, peso] of Object.entries(pesoTema)) {
  for (const [tipo, k] of Object.entries(TEMA_A_TIPOS[tema] ?? {})) calorTipo[tipo] = (calorTipo[tipo] ?? 0) + peso * k;
}
const porTipoPropio = patrones.propias?.por_tipo ?? {};
const mediaGlobal = media(Object.values(porTipoPropio).map(t => t.puntos_media)) ?? 0;
const factorPropio = tipo => {
  const d = porTipoPropio[tipo];
  if (!d) return 1;
  return Math.min(2, Math.max(0.5, ((d.puntos_media ?? 0) + 3) / (mediaGlobal + 3)));
};
const temasDeTipo = tipo => Object.entries(TEMA_A_TIPOS).filter(([, m]) => m[tipo]).map(([t]) => t);
const ganadorasDeTemas = temas => (patrones.ganadoras ?? []).filter(g => temas.includes(g.clasificacion?.tema));

// ── Banco: id más afín al tema caliente ───────────────────────────────────
function textoItem(tipo, x) {
  if (tipo === 'reel_duda') return [x.pregunta, x.pregunta, x.explicacion, x.bloque, x.ley_larga].join(' ');
  if (tipo === 'reel_dentro') return [x.unidad, x.gancho, x.explicacion, ...(x.datos ?? [])].join(' ');
  if (tipo === 'reel_que_es') return [x.titular, x.pista, x.kicker, x.pregunta].join(' ');
  return [x.titular, x.pregunta, x.contexto, x.bloque, x.ley_larga].join(' ');
}
const resumenItem = (tipo, x) => textoItem(tipo, x).replace(/\s+/g, ' ').slice(0, 160);

async function elegirId(tipo, ya = new Set()) {
  const b = BANCO_POR_TIPO[tipo];
  const banco = leerBanco(tipo);
  const usadas = new Set(estado[b.usadas] ?? []);
  let libres = banco.filter(x => !usadas.has(x.id) && !ya.has(x.id));
  if (!libres.length) libres = banco.filter(x => !ya.has(x.id));
  const calientes = ganadorasDeTemas(temasDeTipo(tipo));
  if (!calientes.length) return { id: null, nota: 'sin ganadoras de su tema: sigue el orden del banco' };
  const peso = new Map();   // raíz → suma de puntuaciones de las piezas que la mencionan
  for (const g of calientes) {
    for (const r of new Set(tokens(`${g.texto ?? ''} ${g.clasificacion?.gancho_texto ?? ''}`).map(raiz))) peso.set(r, (peso.get(r) ?? 0) + g.puntuacion);
  }
  const puntuadas = libres.map(x => {
    const rs = new Set(tokens(textoItem(tipo, x)).map(raiz));
    let s = 0, comunes = 0; for (const r of rs) if (peso.has(r)) { s += peso.get(r); comunes++; }
    return { x, comunes, s: comunes >= 2 ? s / Math.pow(Math.max(rs.size, 1), 0.25) : 0 };   // al menos 2 raíces en común
  }).sort((a, b2) => b2.s - a.s);
  if (!puntuadas.length || puntuadas[0].s <= 0) return { id: null, nota: 'ningún elemento del banco encaja con lo caliente: sigue el orden del banco' };
  let elegido = puntuadas[0].x;
  if (usarIA) {
    const id = await ia.elegirIdAfin({
      tema: b.tema, ejemplos: calientes.slice(0, 5).map(g => g.clasificacion?.gancho_texto || g.texto),
      candidatos: puntuadas.slice(0, 6).filter(p => p.s > 0).map(p => ({ id: p.x.id, texto: resumenItem(tipo, p.x) })),
    });
    if (id) elegido = libres.find(x => x.id === id) ?? elegido;
  }
  return { id: elegido.id, nota: `elegido entre lo no usado del banco por afinidad con lo caliente («${calientes[0].clasificacion?.gancho_texto || calientes[0].texto.slice(0, 40)}»)` };
}

// ── Borrador nuevo de «La duda del opositor» (máx. 1/día, solo con IA; ver lib/borrador.mjs) ──
let borradores = [];
let dudaNueva = null;
if (usarIA) {
  dudaNueva = await borradorDuda({ patrones, fecha, escribir: !SIN_GUARDAR }).catch(e => { console.error(`  borrador de duda abortado: ${e.message}`); return null; });
  if (dudaNueva) borradores = [{ banco: 'dudas', id: dudaNueva.id }];
}

// ── Gancho y hashtags ──────────────────────────────────────────────────────
function ganchoTipoPara(tipo) {
  const gs = ganadorasDeTemas(temasDeTipo(tipo));
  const acum = {};
  for (const g of gs) { const t = g.clasificacion?.gancho_tipo; if (t && t !== 'otro') acum[t] = (acum[t] ?? 0) + g.puntuacion; }
  const t = Object.entries(acum).sort((a, b) => b[1] - a[1])[0]?.[0];
  return t ?? patrones.patrones?.ganchos?.find(g => g.gancho_tipo !== 'otro')?.gancho_tipo ?? 'pregunta_directa';
}
async function ganchoPara(tipo, rng) {
  if (!TIPOS_CON_GANCHO.includes(tipo)) return { texto: null, gancho_tipo: null, origen: 'no aplica' };
  const gancho_tipo = ganchoTipoPara(tipo);
  const tema = temasDeTipo(tipo)[0] ?? 'otro';
  if (usarIA) {
    const ejemplos = (patrones.ganadoras ?? []).filter(g => g.clasificacion?.gancho_tipo === gancho_tipo).slice(0, 5).map(g => g.clasificacion.gancho_texto).filter(Boolean);
    const texto = await ia.redactarGancho({ gancho_tipo, tema, tipo_motor: tipo, ejemplos });
    if (texto) return { texto, gancho_tipo, origen: 'IA' };
  }
  const pool = (GANCHOS[tipo] ?? GANCHOS.reel).filter(g => g.length <= 90);
  return { texto: elegir(pool, rng), gancho_tipo, origen: 'copys.mjs' };
}
const HASHTAGS_COPYS = new Set(HASHTAGS.map(h => sinTildes(h)));
function hashtagsPara(tipo, rng) {
  const cuenta = new Map();
  const propios = new Set(ganadorasDeTemas(temasDeTipo(tipo)).map(g => g.id_externo));
  for (const g of patrones.ganadoras ?? []) {
    for (const h of g.hashtags ?? []) if (HASHTAGS_COPYS.has(h)) cuenta.set(h, (cuenta.get(h) ?? 0) + (propios.has(g.id_externo) ? 2 : 1));
  }
  const top = [...cuenta.entries()].sort((a, b) => b[1] - a[1]).map(([h]) => h).slice(0, 5);
  const resto = HASHTAGS.filter(h => !top.includes(sinTildes(h)));
  while (top.length < 5 && resto.length) top.push(sinTildes(resto.splice(Math.floor(rng() * resto.length), 1)[0]));
  return top;
}

// ── Decisión por franja ────────────────────────────────────────────────────
const franjas = {};
const elegidosHoy = new Set();
const idsHoy = new Set();
for (const franja of FRANJAS) {
  const permitidos = config.franjas_permitidas[franja] ?? [];
  if (!permitidos.length) continue;
  const rng = rngConSemilla(`${fecha}|${franja}|radar`);
  const tipoAyer = historialPrevio.find(h => h.fecha === ayer && h.franja === franja)?.tipo_publicado
    ?? publicadoAyer[franja]?.tipo
    ?? historialPrevio.find(h => h.fecha === ayer && h.franja === franja)?.tipo_decidido ?? null;
  // Un tipo no sale dos veces el mismo día (salvo que no quede otro): las carpetas de la cola y el
  // candado de franjas se llevan por el nombre del tipo.
  const libresHoy = permitidos.filter(t => !elegidosHoy.has(t));
  const candidatos = (libresHoy.length ? libresHoy : permitidos).map(tipo => {
    const f = factorPropio(tipo), calor = calorTipo[tipo] ?? 0;
    let s = f * (1 + 4 * calor);
    const notas = [];
    if (tipo !== 'reel_concepto' && tipoAyer === tipo) { s *= 0.4; notas.push('repetía el de ayer (×0,4)'); }
    s *= 0.95 + 0.1 * rng();
    return { tipo, s, f, calor, notas };
  }).sort((a, b) => b.s - a.s);
  const g = candidatos[0];
  elegidosHoy.add(g.tipo);

  const ids = {};
  let notaId = '';
  if (BANCO_POR_TIPO[g.tipo]) {
    const b = BANCO_POR_TIPO[g.tipo];
    if (g.tipo === 'reel_duda' && dudaNueva && !idsHoy.has(dudaNueva.id)) { ids[b.env] = dudaNueva.id; notaId = 'duda NUEVA creada hoy sobre lo caliente'; }
    else { const r = await elegirId(g.tipo, idsHoy); if (r.id) ids[b.env] = r.id; notaId = r.nota; }
    if (ids[b.env]) idsHoy.add(ids[b.env]);
  }
  const gancho = await ganchoPara(g.tipo, rng);
  const hashtags = hashtagsPara(g.tipo, rng);
  const temas = temasDeTipo(g.tipo).filter(t => pesoTema[t]);
  const motivo = [
    temas.length ? `tema ${temas.map(t => `${t} ${pct(pesoTema[t])}`).join(' + ')} en el mercado` : 'sin tema caliente específico',
    porTipoPropio[g.tipo] ? `lo nuestro rinde ${porTipoPropio[g.tipo].puntos_media} pts de media (×${redondear(g.f, 2)})` : 'sin medición propia (×1)',
    ...g.notas, notaId,
  ].filter(Boolean).join('; ');
  franjas[franja] = { tipo: g.tipo, ids, gancho: gancho.texto, gancho_tipo: gancho.gancho_tipo, hashtags, motivo };
  franjas[franja].alternativas = candidatos.slice(1, 3).map(c => `${c.tipo} ${redondear(c.s, 2)}`);
  franjas[franja]._origen_gancho = gancho.origen;
}

const decision = { fecha, generado_en: new Date().toISOString(), ...(DEMO ? { demo: true } : {}), franjas: Object.fromEntries(Object.entries(franjas).map(([k, v]) => { const { _origen_gancho, ...resto } = v; return [k, resto]; })), borradores_nuevos: borradores };
if (!SIN_GUARDAR) await kvGuardar('radar_decision', decision);

// Historial (máx. 60): sustituye las entradas de esta misma fecha y mantiene lo demás.
const resto = ((await kvLeer('radar_historial')) ?? []).filter(h => !h.demo || DEMO).filter(h => !(h.fecha === fecha && !!h.demo === DEMO));   // una ejecución real borra las huellas de demo
const nuevas = FRANJAS.filter(f => franjas[f]).map(f => ({ fecha, franja: f, tipo_decidido: franjas[f].tipo, tipo_publicado: null, hecho: false, ...(DEMO ? { demo: true } : {}) }));
if (!SIN_GUARDAR) await kvGuardar('radar_historial', [...resto, ...nuevas].sort((a, b) => (b.fecha.localeCompare(a.fecha)) || (FRANJAS.indexOf(a.franja) - FRANJAS.indexOf(b.franja))).slice(0, 60));

// ── Salida legible ─────────────────────────────────────────────────────────
console.log(`\n══ Radar · decisión para ${fecha}${HOY ? ' (HOY)' : ''}${DEMO ? ' · DEMO' : ''} ══`);
for (const f of FRANJAS) {
  const x = franjas[f]; if (!x) continue;
  console.log(`\n▸ ${f}: ${x.tipo}${Object.keys(x.ids).length ? `  [${Object.entries(x.ids).map(([k, v]) => `${k}=${v}`).join(' ')}]` : ''}`);
  console.log(`  gancho (${x._origen_gancho}${x.gancho_tipo ? `, ${x.gancho_tipo}` : ''}): ${x.gancho ?? '— (el tipo trae su propia primera línea)'}`);
  console.log(`  hashtags: ${x.hashtags.join(' ')}`);
  console.log(`  motivo: ${x.motivo}`);
  console.log(`  alternativas: ${x.alternativas.join(', ')}`);
}
if (borradores.length) console.log(`\nBorrador nuevo: ${borradores.map(b => `${b.banco}/${b.id}`).join(', ')}`);
