// Radar · paso 4: INFORME. Escribe radar/INFORME.md (el tablero que se lee en el repo) y marca en
// `radar_historial` qué franjas de ayer (y de los dos días anteriores) se publicaron de verdad,
// cruzando con los kv `registro` (Instagram) y `tiktok_registro`.
//   node radar/informe.mjs [--demo]
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { kvLeer, kvGuardar, hoyMadrid } from '../lib/util.mjs';
import { leerPiezas } from './lib/piezas.mjs';
import { cargarConfig, FRANJAS, DIR_RADAR, fechaMadrid, sumarDias, publicadoEn, puntuacionPropia, puntuacionMercado, esEstrella, redondear } from './lib/comun.mjs';

const DEMO = process.argv.includes('--demo');
const hoy = hoyMadrid();
const ayer = sumarDias(hoy, -1);
const config = cargarConfig();
const celda = s => String(s ?? '').replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim();
const pct = v => `${Math.round((v ?? 0) * 100)} %`;
const corto = (s, n = 70) => { const t = celda(s); return t.length > n ? t.slice(0, n - 1) + '…' : t; };
const num = v => (v == null ? '—' : Number(v).toLocaleString('es-ES'));
const ETIQUETA = { manana_tiktok: 'Mañana · TikTok', mediodia: 'Mediodía', concepto: 'Concepto del día', tarde: 'Tarde' };
const delModo = p => (p.fuente === 'demo') === DEMO;

const patrones = await kvLeer('radar_patrones');
const decision = await kvLeer('radar_decision');
const explorar = await kvLeer('radar_ultimo_explorar');
let historial = (await kvLeer('radar_historial')) ?? [];

// ── Puntos propios de ayer ────────────────────────────────────────────────
const propias = (await leerPiezas({ dias: 14, propia: true })).filter(delModo);
const segIG = patrones?.propias?.seguidores_ig;
const puntosDe = p => (p.puntuacion != null ? Number(p.puntuacion) : puntuacionPropia(p, segIG));
const deAyer = propias.filter(p => p.publicado_en && fechaMadrid(p.publicado_en) === ayer);
const puntosAyer = redondear(deAyer.reduce((s, p) => s + puntosDe(p), 0), 1);
const puntosPorDia = {};
for (const p of propias) { const d = fechaMadrid(p.publicado_en); puntosPorDia[d] = (puntosPorDia[d] ?? 0) + puntosDe(p); }
const objetivo = config.objetivo_diario_puntos;

// ── Franjas de ayer: decidido vs publicado (y actualización del historial) ──
const publicado = {};
for (const d of [sumarDias(hoy, -2), sumarDias(hoy, -1)]) publicado[d] = await publicadoEn(d).catch(() => ({}));
let cambios = false;
for (const h of historial) {
  if (!!h.demo !== DEMO) continue;
  const pub = publicado[h.fecha]?.[h.franja];
  if (!pub && !(h.fecha in publicado)) continue;
  const hecho = !!pub, tipo = pub?.tipo ?? null;
  if (h.hecho !== hecho || h.tipo_publicado !== tipo) { h.hecho = hecho; h.tipo_publicado = tipo; cambios = true; }
}
if (cambios) await kvGuardar('radar_historial', historial);
const decididoAyer = Object.fromEntries(historial.filter(h => h.fecha === ayer && !!h.demo === DEMO).map(h => [h.franja, h]));
function chip(franja) {
  const dec = decididoAyer[franja], pub = publicado[ayer]?.[franja];
  if (pub && dec) return pub.tipo === dec.tipo_decidido ? `✅ HECHO · ${pub.tipo}` : `✅ HECHO · publicado ${pub.tipo ?? '¿?'} (el radar decidió ${dec.tipo_decidido})`;
  if (pub) return `✅ HECHO · ${pub.tipo ?? '¿?'} (sin decisión del radar)`;
  if (dec) return `❌ NO HECHO · decidido ${dec.tipo_decidido}`;
  return '— sin actividad ni decisión';
}

// ── Top 10 del mercado (7 días) ────────────────────────────────────────────
const mercado = (await leerPiezas({ dias: 7, propia: false })).filter(delModo)
  .map(p => ({ ...p, pt: p.puntuacion != null ? Number(p.puntuacion) : puntuacionMercado(p) }))
  .sort((a, b) => b.pt - a.pt).slice(0, 10);
const clasif = Object.fromEntries((patrones?.ganadoras ?? []).map(g => [`${g.plataforma}|${g.id_externo}`, g.clasificacion]));

// ── Documento ──────────────────────────────────────────────────────────────
const L = [];
L.push(`# Radar BluCop · ${hoy}${DEMO ? ' · DEMO (datos de ejemplo)' : ''}`);
L.push('');
L.push(`> Generado por \`radar/informe.mjs\` el ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC. El radar decide solo; este informe es para mirar, no para aprobar.`);
L.push('');
L.push('## Tablero');
L.push('');
const estadoPuntos = puntosAyer >= objetivo ? '✅ objetivo cumplido' : `❌ faltaron ${redondear(objetivo - puntosAyer, 1)}`;
L.push(`**Puntos propios de ayer (${ayer}):** ${puntosAyer} / ${objetivo} · ${estadoPuntos} · ${deAyer.length} pieza/s medida/s`);
L.push('');
L.push('| Franja de ayer | Estado |');
L.push('|---|---|');
for (const f of FRANJAS) L.push(`| ${ETIQUETA[f]} | ${chip(f)} |`);
L.push('');
const ultimos = Object.entries(puntosPorDia).sort().slice(-7).map(([d, v]) => `${d.slice(5)}: ${redondear(v, 1)}`);
if (ultimos.length) L.push(`Puntos propios por día de publicación (últimos 7): ${ultimos.join(' · ')}`, '');

L.push('## Decisión de mañana', '');
if (decision?.franjas) {
  const aviso = decision.fecha < hoy ? ' ⚠️ (decisión antigua)' : '';
  L.push(`Decisión para **${decision.fecha}**${aviso}${decision.demo ? ' · demo' : ''}:`, '');
  L.push('| Franja | Tipo | Id elegido | Gancho | Motivo |', '|---|---|---|---|---|');
  for (const f of FRANJAS) {
    const x = decision.franjas[f]; if (!x) continue;
    L.push(`| ${ETIQUETA[f]} | \`${x.tipo}\` | ${celda(Object.values(x.ids ?? {}).join(', ')) || '(orden del banco)'} | ${corto(x.gancho ?? '— (primera línea propia del tipo)', 60)} | ${corto(x.motivo, 220)} |`);
  }
  if (decision.borradores_nuevos?.length) L.push('', `Borrador nuevo: ${decision.borradores_nuevos.map(b => `${b.banco}/${b.id}`).join(', ')}`);
  const tags = decision.franjas[FRANJAS.find(f => decision.franjas[f])]?.hashtags;
  if (tags) L.push('', `Hashtags: ${tags.join(' ')}`);
} else L.push('_Sin decisión guardada (`node radar/decidir.mjs`)._');
L.push('');

L.push('## Mercado: top 10 de los últimos 7 días', '');
if (mercado.length) {
  L.push('| # | Cuenta | Vistas | Puntos | Tema | Pieza |', '|---|---|---:|---:|---|---|');
  mercado.forEach((p, i) => {
    const c = clasif[`${p.plataforma}|${p.id_externo}`] ?? p.clasificacion;
    const estrella = esEstrella(p, p.pt) ? ' ⭐' : '';
    L.push(`| ${i + 1} | ${p.plataforma === 'tiktok' ? 'TT' : 'IG'} @${celda(p.cuenta)} | ${num(p.vistas)}${estrella} | ${redondear(p.pt, 1)} | ${celda(c?.tema ?? '—')} | [${corto(c?.gancho_texto || p.texto, 70)}](${p.url ?? ''}) |`);
  });
} else L.push('_Sin piezas del mercado en la tabla (¿ha corrido `explorar`?)._');
L.push('');
L.push('⭐ = estrella (≥ 50.000 vistas o ≥ 10 puntos). Puntos = vistas / seguidores de la cuenta (mín. 500).', '');

L.push('## Patrones', '');
if (patrones) {
  L.push(patrones.resumen_md, '');
  const tabla = (titulo, filas, clave) => {
    if (!filas?.length) return;
    L.push(`**${titulo}:** ${filas.slice(0, 6).map(f => `${f[clave]} ${pct(f.peso)} (${f.n})`).join(' · ')}`, '');
  };
  tabla('Temas', patrones.patrones.temas, 'tema');
  tabla('Ganchos', patrones.patrones.ganchos, 'gancho_tipo');
  tabla('Formatos', patrones.patrones.formatos, 'formato');
  tabla('CTA', patrones.patrones.ctas, 'cta');
  const ej = patrones.patrones.ganchos?.[0]?.ejemplos;
  if (ej?.length) L.push(`Ejemplos del gancho que gana (${patrones.patrones.ganchos[0].gancho_tipo}): ${ej.map(e => `«${corto(e, 80)}»`).join(' · ')}`, '');
} else L.push('_Sin patrones (`node radar/minar.mjs`)._', '');

L.push('## Lo nuestro por tipo', '');
const pt = patrones?.propias?.por_tipo ?? {};
if (Object.keys(pt).length) {
  L.push(`Seguidores: Instagram ${num(patrones.propias.seguidores_ig)} · TikTok ${num(patrones.propias.seguidores_tt)}`, '');
  L.push('| Tipo | Piezas | Puntos (media) | Alcance (mediana) | Vistas (mediana) |', '|---|---:|---:|---:|---:|');
  for (const [tipo, d] of Object.entries(pt).sort((a, b) => b[1].puntos_media - a[1].puntos_media)) {
    L.push(`| \`${tipo}\` | ${d.n} | ${d.puntos_media} | ${num(d.alcance_mediana)} | ${num(d.vistas_mediana)} |`);
  }
  const f = x => `\`${x.tipo ?? '?'}\` (${x.puntos} pts${x.alcance != null ? `, alcance ${x.alcance}` : ''})`;
  L.push('', `Mejor: ${patrones.propias.mejor.map(f).join(' · ')}`, `Peor: ${patrones.propias.peor.map(f).join(' · ')}`);
} else L.push('_Sin piezas propias medidas con tipo._');
L.push('');

if (explorar) {
  L.push('## Presupuesto del explorador', '');
  const plano = (o, pre = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' && !Array.isArray(v) ? plano(v, `${pre}${k}.`) : [[`${pre}${k}`, Array.isArray(v) ? v.join(', ') : v]]));
  for (const [k, v] of plano(explorar)) L.push(`- ${k}: ${v}`);
  L.push('');
}

writeFileSync(path.join(DIR_RADAR, 'INFORME.md'), L.join('\n'));
console.log(`INFORME.md escrito (${L.length} líneas) · puntos de ayer ${puntosAyer}/${objetivo}${cambios ? ' · historial actualizado' : ''}`);
