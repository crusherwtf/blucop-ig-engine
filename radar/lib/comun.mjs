// Piezas comunes de minar / decidir / informe: configuración, puntuaciones, categorías cerradas,
// tabla tema → tipo del motor y utilidades de texto. (Contrato: radar/ESPECIFICACION.md.)
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { RAIZ, URL_SUPABASE, claveServicio, leerRegistro, kvLeer } from '../../lib/util.mjs';

export const DIR_RADAR = path.join(RAIZ, 'radar');

// ── Configuración (radar/config.json); si falta, los valores de la especificación ──
export const CONFIG_POR_DEFECTO = {
  presupuesto: { resultados_dia: 45, domingo_multiplicador: 3 },
  propias: { tiktok: 'blucop.app', instagram: 'blucop_app' },
  franjas_permitidas: {
    manana_tiktok: ['reel_psico', 'reel_trampa', 'reel_duda', 'reel_dato', 'reel_que_es', 'reel_dentro'],
    mediodia: ['reel', 'reel_trampa', 'reel_duda', 'reel_que_es', 'reel_psico', 'reel_dentro', 'reel_dato'],
    concepto: ['reel_concepto'],
    tarde: ['reel_duelo', 'reel_numero', 'reel_dato', 'reel_duda'],
  },
  objetivo_diario_puntos: 20,
};
export const FRANJAS = ['manana_tiktok', 'mediodia', 'concepto', 'tarde'];

export function cargarConfig() {
  const f = path.join(DIR_RADAR, 'config.json');
  let c = {};
  try { if (existsSync(f)) c = JSON.parse(readFileSync(f, 'utf8')); } catch (e) { console.error(`Aviso: radar/config.json ilegible (${e.message}); uso los valores por defecto.`); }
  return { ...CONFIG_POR_DEFECTO, ...c, franjas_permitidas: { ...CONFIG_POR_DEFECTO.franjas_permitidas, ...(c.franjas_permitidas ?? {}) } };
}

// ── Categorías cerradas ────────────────────────────────────────────────────
export const TEMAS = ['convocatoria', 'duda_legal', 'policia_por_dentro', 'material', 'articulo', 'test', 'psico', 'motivacion', 'historia_personal', 'otro'];
export const GANCHOS_TIPO = ['pregunta_directa', 'dato_cifra', 'polemica', 'error_comun', 'lista', 'historia', 'reto', 'noticia'];
export const FORMATOS = ['cara', 'texto_sobre_video', 'captura_pantalla', 'animacion', 'otro'];
export const CTAS_TIPO = ['comentar', 'compartir', 'guardar', 'seguir', 'enlace', 'ninguna'];

// Tema → tipos del motor (peso con el que el tema empuja a cada tipo; `test` se reparte).
export const TEMA_A_TIPOS = {
  convocatoria: { reel_dato: 1 },
  duda_legal: { reel_duda: 1 },
  policia_por_dentro: { reel_dentro: 1 },
  material: { reel_que_es: 1 },
  articulo: { reel_concepto: 1 },
  test: { reel: 0.5, reel_trampa: 0.5 },
  psico: { reel_psico: 1 },
  motivacion: { reel_numero: 1 },
  historia_personal: { reel_numero: 1 },
  otro: {},
};
// Tipo del motor → banco de contenido y variable de entorno de generar.mjs.
export const BANCO_POR_TIPO = {
  reel_duda: { fichero: 'dudas.json', env: 'IG_DUDA_ID', usadas: 'usadas_dudas', tema: 'duda_legal' },
  reel_dentro: { fichero: 'dentro.json', env: 'IG_DENTRO_ID', usadas: 'usados_dentro', tema: 'policia_por_dentro' },
  reel_que_es: { fichero: 'que-es.json', env: 'IG_QUE_ES_ID', usadas: 'usados_que_es', tema: 'material' },
  reel_concepto: { fichero: 'conceptos.json', env: 'IG_CONCEPTO_ID', usadas: 'usados_conceptos_dia', tema: 'articulo' },
};
// Tipos cuyo caption pasa por montarCaption() de generar.mjs y, por tanto, usan el gancho del radar.
export const TIPOS_CON_GANCHO = ['reel', 'reel_trampa', 'reel_psico', 'reel_duelo', 'reel_numero', 'reel_dato'];

export function leerBanco(tipo) {
  const b = BANCO_POR_TIPO[tipo];
  return b ? JSON.parse(readFileSync(path.join(RAIZ, b.fichero), 'utf8')) : [];
}

// ── Puntuaciones ───────────────────────────────────────────────────────────
const n0 = v => (Number.isFinite(Number(v)) ? Number(v) : 0);
export const redondear = (v, d = 2) => (Number.isFinite(v) ? Math.round(v * 10 ** d) / 10 ** d : null);

// Mercado: cuánto supera la pieza a su propia base.
// Si la fuente no da los seguidores (los hashtags de Instagram no los traen), se asume una cuenta
// mediana del nicho (20.000): si no, 900K vistas sin base darían 1.800 puntos y taparían todo.
const SEGUIDORES_DESCONOCIDOS = 20000;
export const puntuacionMercado = p => n0(p.vistas) / Math.max(n0(p.seguidores_cuenta) || SEGUIDORES_DESCONOCIDOS, 500);
// Propia: lo que reparte Instagram (no las vistas). En TikTok, sin alcance: vistas/50.
export function puntuacionPropia(p, seguidoresPropios) {
  const base = 5 * n0(p.compartidos) + 3 * n0(p.guardados) + 2 * n0(p.comentarios);
  if (p.plataforma === 'instagram' || p.alcance != null) {
    const seg = n0(seguidoresPropios) || n0(p.seguidores_cuenta);
    return base + Math.max(0, n0(p.alcance) - seg) / 10;
  }
  return base + n0(p.vistas) / 50;
}
export const esEstrella = (p, punt) => n0(p.vistas) >= 50000 || punt >= 10;
export const esGanadora = (p, punt) => punt >= 2 || n0(p.vistas) >= 10000;

export function mediana(xs) {
  const a = xs.filter(Number.isFinite).sort((x, y) => x - y);
  if (!a.length) return null;
  const m = Math.floor(a.length / 2);
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
}
export const media = xs => { const a = xs.filter(Number.isFinite); return a.length ? a.reduce((s, x) => s + x, 0) / a.length : null; };

// ── Texto ──────────────────────────────────────────────────────────────────
export const sinTildes = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
export function hashtagsDe(texto) {
  return [...new Set((String(texto ?? '').match(/#[\p{L}\p{N}_]+/gu) ?? []).map(h => sinTildes(h)))];
}
const PARADAS = new Set(('para como pero esto esta este estos estas desde hasta sobre entre cuando donde porque cual cuales quien que con sin los las del una unos unas por mas muy todo toda todos todas puede pueden tiene tienen hace hacer sera ser son fue han hay ese esa eso nos les sus tus mis hoy ahora aqui alli siempre nunca solo tambien policia nacional oposicion oposiciones opositor opositores').split(' '));
export function tokens(texto) {
  return sinTildes(texto).replace(/#/g, ' ').split(/[^a-z0-9ñ]+/).filter(t => t.length >= 4 && !PARADAS.has(t));
}

// Fecha (YYYY-MM-DD) en Madrid de un instante cualquiera, y suma de días a una fecha YYYY-MM-DD.
export const fechaMadrid = d => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid' }).format(new Date(d));
export function sumarDias(fecha, n) {
  const d = new Date(`${fecha}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

// ── Supabase: PATCH por PK y borrado de demo (lectura/upsert: lib/piezas.mjs) ──
async function cab(extra = {}) { const k = await claveServicio(); return { apikey: k, Authorization: `Bearer ${k}`, ...extra }; }
export async function patchPieza(plataforma, id, campos) {
  const url = `${URL_SUPABASE}/rest/v1/radar_piezas?plataforma=eq.${encodeURIComponent(plataforma)}&id_externo=eq.${encodeURIComponent(id)}`;
  const res = await fetch(url, { method: 'PATCH', headers: await cab({ 'Content-Type': 'application/json', Prefer: 'return=minimal' }), body: JSON.stringify(campos) });
  if (!res.ok) throw new Error(`patchPieza ${res.status}: ${(await res.text()).slice(0, 200)}`);
}

// ── Historial de franjas del motor ─────────────────────────────────────────
// Registro de Instagram: carpeta `<fecha>-<tipo>` / `concepto-<fecha>`; historias aparte.
export function franjaDeCarpeta(carpeta) {
  const c = String(carpeta ?? '');
  if (/-(historia_|h_)/.test(c)) return null;
  if (/^concepto-/.test(c)) return 'concepto';
  if (/-(motivacion|cuenta_atras|reel_duelo|reel_numero|tarde)$/.test(c)) return 'tarde';
  return 'mediodia';
}
export function tipoDeCarpeta(carpeta) {
  const c = String(carpeta ?? '');
  if (/^concepto-/.test(c)) return 'reel_concepto';
  return c.replace(/^\d{4}-\d{2}-\d{2}-/, '').replace(/-(tiktok|tarde)$/, '') || null;
}
// Qué se publicó un día (Madrid) por franja del radar: { franja: { tipo, via } } mirando `registro` (IG) y `tiktok_registro`.
export async function publicadoEn(fecha) {
  const salida = {};
  const { publicaciones } = await leerRegistro();
  for (const p of publicaciones) {
    if (!p.cuando || fechaMadrid(p.cuando) !== fecha) continue;
    const f = franjaDeCarpeta(p.carpeta);
    if (f && !salida[f]) salida[f] = { tipo: tipoDeCarpeta(p.carpeta), via: 'instagram' };
  }
  const tt = (await kvLeer('tiktok_registro')) ?? { publicaciones: [] };
  for (const p of tt.publicaciones) {
    if (!p.cuando || fechaMadrid(p.cuando) !== fecha || !p.franja) continue;
    const f = p.franja === 'manana' ? 'manana_tiktok' : p.franja;
    if (!FRANJAS.includes(f)) continue;
    if (f === 'manana_tiktok' || !salida[f]) salida[f] = { tipo: p.tipo ?? tipoDeCarpeta(p.carpeta), via: f === 'manana_tiktok' ? 'tiktok' : (salida[f]?.via ?? 'tiktok') };
  }
  return salida;
}
