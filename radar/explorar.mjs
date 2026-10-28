// EXPLORADOR del radar: lee el mercado (TikTok/Instagram vía Apify) y mide nuestras propias
// piezas (Graph API de Instagram + Apify para TikTok) y lo deja todo en `radar_piezas`.
// Ver radar/ESPECIFICACION.md.
//   node radar/explorar.mjs                 → mercado + propias
//   node radar/explorar.mjs --solo-propias  → solo propias de Instagram (no gasta Apify)
//   node radar/explorar.mjs --demo          → carga radar/demo/piezas.json (fuente 'demo')
//   node radar/explorar.mjs --sin-guardar   → hace todo menos escribir; imprime lo que haría
// Cada sensor va en su try/catch: un fallo se avisa y no tumba a los demás. Sale con 0 si
// al menos uno funcionó (el radar nunca debe romper el motor).
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { kvLeer, leerToken, envDeZshenv, kvGuardar } from '../lib/util.mjs';
import { ejecutarActor, tokenApify } from './lib/apify.mjs';
import { upsertPiezas } from './lib/piezas.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const CFG = JSON.parse(readFileSync(path.join(DIR, 'config.json'), 'utf8'));
const args = new Set(process.argv.slice(2));
const SOLO_PROPIAS = args.has('--solo-propias');
const DEMO = args.has('--demo');
const SIN_GUARDAR = args.has('--sin-guardar');

const GRAPH = 'https://graph.instagram.com/v23.0';
const DIAS_PROPIAS = 14;
const PROPIAS_TT_RESULTADOS = 10;

const resumen = { porFuente: {}, apifyResultados: 0, propiasMedidas: 0, sensoresOk: 0, sensoresFallidos: 0 };

// ── Utilidades ────────────────────────────────────────────────────────────────
const num = v => (v === null || v === undefined || v === '' || Number.isNaN(Number(v)) ? null : Math.round(Number(v)));
const limpiarCuenta = c => String(c ?? '').replace(/^@/, '').trim();
const minus = c => limpiarCuenta(c).toLowerCase();
const redondea = (n, d = 2) => (n === null || n === undefined ? null : Math.round(n * 10 ** d) / 10 ** d);

function esDomingoMadrid() {
  return new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Madrid', weekday: 'short' }).format(new Date()) === 'Sun';
}

// Nombres que consideramos «nuestros»: config + los @ que aparecen en las URLs de tiktok_registro
// (la cuenta que publica de verdad puede llamarse distinto a la de la config).
const nuestras = new Set([minus(CFG.propias.tiktok), minus(CFG.propias.instagram)]);

// ── Puntuación (especificación) ───────────────────────────────────────────────
// Mercado: cuánto supera la pieza a su propia base de seguidores.
// Propias: lo que reparte Instagram (compartidos, guardados, comentarios, alcance nuevo).
function puntuar(f, segPropiosIG) {
  const v = f.vistas ?? null;
  if (!f.propia) {
    if (v === null) return null;
    return redondea(v / Math.max(f.seguidores_cuenta || 20000, 500));   // sin seguidores conocidos: cuenta mediana del nicho (igual que radar/lib/comun.mjs)
  }
  const base = 5 * (f.compartidos ?? 0) + 3 * (f.guardados ?? 0) + 2 * (f.comentarios ?? 0);
  if (f.plataforma === 'tiktok') return redondea(base + (v ?? 0) / 50);
  const seg = segPropiosIG ?? f.seguidores_cuenta ?? 0;
  return redondea(base + Math.max(0, (f.alcance ?? 0) - seg) / 10);
}

// ── Normalizadores de Apify ───────────────────────────────────────────────────
function normalizarTikTok(it, fuente) {
  if (!it || it.error || it.id == null) return null;
  const cuenta = limpiarCuenta(it.authorMeta?.name);
  return {
    plataforma: 'tiktok',
    id_externo: String(it.id),
    cuenta,
    url: it.webVideoUrl ?? null,
    texto: it.text ?? null,
    publicado_en: it.createTimeISO ?? null,
    duracion_s: num(it.videoMeta?.duration),
    vistas: num(it.playCount),
    likes: num(it.diggCount),
    comentarios: num(it.commentCount),
    compartidos: num(it.shareCount),
    guardados: num(it.collectCount),
    seguidores_cuenta: num(it.authorMeta?.fans),
    fuente,
  };
}

function normalizarInstagram(it, fuente) {
  if (!it || it.error || it.id == null) return null;
  const likes = num(it.likesCount);
  return {
    plataforma: 'instagram',
    id_externo: String(it.id),
    cuenta: limpiarCuenta(it.ownerUsername),
    url: it.url ?? null,
    texto: it.caption ?? null,
    publicado_en: it.timestamp ?? null,
    duracion_s: num(it.videoDuration),
    vistas: num(it.videoPlayCount),
    likes: likes === null || likes < 0 ? null : likes,
    comentarios: num(it.commentsCount),
    fuente,
  };
}

// ── Reparto del presupuesto ───────────────────────────────────────────────────
function repartoPresupuesto() {
  const total = Math.floor(CFG.presupuesto.resultados_dia * (esDomingoMadrid() ? CFG.presupuesto.domingo_multiplicador : 1));
  const libre = Math.max(0, total - PROPIAS_TT_RESULTADOS); // las propias de TikTok se descuentan
  const nPerfiles = CFG.tiktok.cuentas.length || 1;
  const nBusq = CFG.tiktok.busquedas.length || 1;
  const nHash = CFG.instagram.hashtags.length || 1;
  return {
    total, libre,
    porPerfil: Math.max(2, Math.floor(libre * 0.5 / nPerfiles)),
    porBusqueda: Math.max(2, Math.floor(libre * 0.25 / nBusq)),
    porHashtag: Math.max(1, Math.floor(libre * 0.25 / nHash)),
  };
}

// ── Sensor: mercado + propias de TikTok (Apify) ───────────────────────────────
async function sensorApify(piezas) {
  const r = repartoPresupuesto();
  console.log(`Presupuesto Apify hoy: ${r.total} resultados (propias TikTok ${PROPIAS_TT_RESULTADOS}; perfiles ${r.porPerfil}/cuenta, búsquedas ${r.porBusqueda}/consulta, hashtags IG ${r.porHashtag}/hashtag)`);

  const tareas = [
    ['propias TikTok', 'apify_perfil', () => ejecutarActor('clockworks~tiktok-scraper',
      { profiles: [limpiarCuenta(CFG.propias.tiktok)], profileSorting: 'latest', resultsPerPage: PROPIAS_TT_RESULTADOS }),
      normalizarTikTok, true],
    ['perfiles TikTok', 'apify_perfil', () => ejecutarActor('clockworks~tiktok-scraper',
      { profiles: CFG.tiktok.cuentas, profileSorting: 'latest', resultsPerPage: r.porPerfil }), normalizarTikTok, false],
    ['búsquedas TikTok', 'apify_busqueda', () => ejecutarActor('clockworks~tiktok-scraper',
      { searchQueries: CFG.tiktok.busquedas, resultsPerPage: r.porBusqueda }), normalizarTikTok, false],
    ['hashtags Instagram', 'apify_hashtag', () => ejecutarActor('apify~instagram-hashtag-scraper',
      { hashtags: CFG.instagram.hashtags, resultsType: 'reels', resultsLimit: r.porHashtag }), normalizarInstagram, false],
  ];

  for (const [nombre, fuente, lanzar, normalizar, esPropia] of tareas) {
    try {
      const items = await lanzar();
      resumen.apifyResultados += items.length;
      const filas = items.map(it => normalizar(it, fuente)).filter(Boolean);
      const ignorados = items.length - filas.length;
      if (esPropia) for (const f of filas) { f.propia = true; nuestras.add(minus(f.cuenta)); }
      piezas.push(...filas);
      console.log(`✓ ${nombre}: ${filas.length} pieza(s)${ignorados ? ` (${ignorados} ignorada(s) por error/sin id)` : ''}`);
      resumen.sensoresOk++;
      if (esPropia) resumen.propiasMedidas += filas.length;
    } catch (e) {
      console.warn(`✗ ${nombre}: ${e.message}`);
      resumen.sensoresFallidos++;
    }
  }
}

// ── Sensor: propias de Instagram (Graph API) ──────────────────────────────────
async function graph(ruta, token) {
  const sep = ruta.includes('?') ? '&' : '?';
  const res = await fetch(`${GRAPH}/${ruta}${sep}access_token=${token}`);
  const cuerpo = await res.json().catch(() => ({}));
  if (!res.ok || cuerpo.error) {
    const err = new Error(cuerpo.error?.message ?? `HTTP ${res.status}`);
    err.codigo = cuerpo.error?.code;
    throw err;
  }
  return cuerpo;
}

function valorMetrica(m) {
  return num(m?.total_value?.value ?? m?.values?.[0]?.value);
}

// Pide las métricas juntas; si la API rechaza alguna, las pide una a una y deja null las que fallen.
// `views` (nueva) ↔ `plays` (antigua): si una no vale, prueba la otra.
async function insights(idMedia, metricas, token) {
  const salida = {};
  const leer = datos => { for (const m of datos.data ?? []) salida[m.name] = valorMetrica(m); };
  try {
    leer(await graph(`${idMedia}/insights?metric=${metricas.join(',')}`, token));
    return salida;
  } catch (e) {
    if (e.codigo === 190) throw e; // token caducado: no sigas por métricas sueltas
  }
  for (const metrica of metricas) {
    const candidatas = metrica === 'views' ? ['views', 'plays'] : [metrica];
    for (const c of candidatas) {
      try { leer(await graph(`${idMedia}/insights?metric=${c}`, token)); if (c === 'plays') salida.views = salida.plays; break; }
      catch (e) { if (e.codigo === 190) throw e; salida[metrica] ??= null; }
    }
  }
  return salida;
}

// «2026-10-28-reel_que_es» → reel_que_es; «concepto-2026-10-27» → reel_concepto; las historias
// (h_*, historia-*) → 'historia' (así minar/decidir pueden apartarlas); piezas «especial-*»:
// las de concepto cuentan como reel_concepto, el resto 'especial'.
function tipoDeCarpeta(carpeta) {
  const c = String(carpeta ?? '');
  if (/^concepto-/.test(c) || /^especial-concepto/.test(c)) return 'reel_concepto';
  if (/^historia-/.test(c)) return 'historia';
  if (/^especial-/.test(c)) return 'especial';
  const m = c.match(/^\d{4}-\d{2}-\d{2}-(.+)$/);
  if (!m) return null;
  const t = m[1].replace(/-tiktok$/, '');
  return /^h_/.test(t) ? 'historia' : t;
}

async function sensorInstagramPropias(piezas) {
  const token = await leerToken();
  if (!token) throw new Error('sin token de Instagram (kv `token`, ~/.blucop-ig-token.json o META_IG_TOKEN)');

  const yo = await graph('me?fields=followers_count,username', token);
  const seguidores = num(yo.followers_count);
  if (yo.username) nuestras.add(minus(yo.username));
  console.log(`Instagram @${yo.username ?? '?'}: ${seguidores ?? '?'} seguidores`);

  const reg = await kvLeer('registro').catch(() => null);
  const tipoPorMedia = new Map((reg?.publicaciones ?? []).filter(p => p.media_id).map(p => [String(p.media_id), tipoDeCarpeta(p.carpeta)]));

  const campos = 'id,caption,media_type,media_product_type,permalink,timestamp,like_count,comments_count';
  const desde = Date.now() - DIAS_PROPIAS * 86400_000;
  let media = [];
  let pagina = await graph(`me/media?fields=${campos}&limit=50`, token);
  for (let i = 0; i < 3; i++) { // 3 páginas de 50 sobran para 14 días
    media.push(...(pagina.data ?? []));
    const ultimo = pagina.data?.at(-1);
    if (!pagina.paging?.next || !ultimo || new Date(ultimo.timestamp).getTime() < desde) break;
    pagina = await (await fetch(pagina.paging.next)).json();
    if (pagina.error) break;
  }
  media = media.filter(m => new Date(m.timestamp).getTime() >= desde);
  console.log(`  ${media.length} publicación(es) de los últimos ${DIAS_PROPIAS} días`);

  let conInsights = 0;
  for (const m of media) {
    const esReel = m.media_product_type === 'REELS';
    const metricas = esReel
      ? ['views', 'reach', 'saved', 'shares', 'comments', 'likes', 'total_interactions', 'ig_reels_avg_watch_time']
      : ['reach', 'saved', 'shares', 'comments', 'likes'];
    let ins = {};
    try { ins = await insights(m.id, metricas, token); conInsights++; }
    catch (e) { console.warn(`  insights de ${m.id} fallidos: ${e.message}`); if (e.codigo === 190) throw e; }

    const tipo = tipoPorMedia.get(String(m.id));
    const fila = {
      plataforma: 'instagram',
      id_externo: String(m.id),
      cuenta: limpiarCuenta(yo.username ?? CFG.propias.instagram),
      propia: true,
      url: m.permalink ?? null,
      texto: m.caption ?? null,
      publicado_en: m.timestamp,
      vistas: esReel ? (ins.views ?? null) : null,
      likes: num(m.like_count) ?? ins.likes ?? null,
      comentarios: num(m.comments_count) ?? ins.comments ?? null,
      compartidos: ins.shares ?? null,
      guardados: ins.saved ?? null,
      alcance: ins.reach ?? null,
      tiempo_medio_s: ins.ig_reels_avg_watch_time != null ? redondea(ins.ig_reels_avg_watch_time / 1000, 2) : null, // la API da milisegundos
      seguidores_cuenta: seguidores,
      fuente: 'graph_insights',
    };
    if (tipo) fila.tipo_motor = tipo; // si no se conoce, no se envía: no pisa un valor anterior
    piezas.push(fila);
  }
  console.log(`✓ propias Instagram: ${media.length} pieza(s) (${conInsights} con insights)`);
  resumen.propiasMedidas += media.length;
  resumen.sensoresOk++;
  return seguidores;
}

// ── tipo_motor de las propias de TikTok (cruce con tiktok_registro) ───────────
async function cruzarTikTokRegistro(piezas) {
  const reg = await kvLeer('tiktok_registro').catch(() => null);
  const entradas = reg?.publicaciones ?? [];
  for (const e of entradas) { // los @ de las URLs del registro también son nuestros
    const m = String(e.url ?? '').match(/tiktok\.com\/@([^/]+)/);
    if (m) nuestras.add(minus(m[1]));
  }
  for (const f of piezas) {
    if (f.plataforma !== 'tiktok' || !nuestras.has(minus(f.cuenta))) continue;
    f.propia = true;
    // 1.º por id del vídeo en la URL; 2.º por cercanía temporal (≤ 4 h) entre publicado_en y `cuando`.
    let e = entradas.find(x => x.url && x.url.includes(`/video/${f.id_externo}`));
    if (!e && f.publicado_en) {
      const t = new Date(f.publicado_en).getTime();
      let mejor = null; let dist = 4 * 3600_000;
      for (const x of entradas) {
        const d = Math.abs(new Date(x.cuando).getTime() - t);
        if (d < dist) { dist = d; mejor = x; }
      }
      e = mejor;
    }
    if (e?.tipo) f.tipo_motor = e.tipo;
  }
}

// ── Modo demo ─────────────────────────────────────────────────────────────────
function sensorDemo(piezas) {
  const fichero = path.join(DIR, 'demo', 'piezas.json');
  if (!existsSync(fichero)) {
    console.warn(`--demo: todavía no existe ${fichero}; nada que cargar.`);
    return false;
  }
  const filas = JSON.parse(readFileSync(fichero, 'utf8'));
  filas.forEach((f, i) => {
    piezas.push({ ...f, id_externo: String(f.id_externo ?? `demo-${i}`), plataforma: f.plataforma ?? 'tiktok', fuente: 'demo', propia: !!f.propia });
  });
  console.log(`✓ demo: ${filas.length} pieza(s) de ${fichero}`);
  resumen.sensoresOk++;
  return true;
}

// ── Principal ─────────────────────────────────────────────────────────────────
const piezas = [];
let segPropiosIG = null;

if (DEMO) {
  const hay = sensorDemo(piezas);
  if (!hay) process.exit(0);
} else {
  try { segPropiosIG = await sensorInstagramPropias(piezas); }
  catch (e) { console.warn(`✗ propias Instagram: ${e.message}`); resumen.sensoresFallidos++; }

  if (SOLO_PROPIAS) {
    console.log('--solo-propias: no se llama a Apify.');
  } else if (!tokenApify()) {
    console.warn('Sin APIFY_TOKEN: no hay mercado ni propias de TikTok; solo se miden las propias de Instagram.');
  } else {
    await sensorApify(piezas);
  }
  try { await cruzarTikTokRegistro(piezas); }
  catch (e) { console.warn(`(no se pudo cruzar tiktok_registro: ${e.message})`); }
}

// Marca y puntúa
for (const f of piezas) {
  if (nuestras.has(minus(f.cuenta))) f.propia = true;
  f.propia = !!f.propia;
  f.puntuacion = puntuar(f, segPropiosIG);
  resumen.porFuente[f.fuente] = (resumen.porFuente[f.fuente] ?? 0) + 1;
}

if (SIN_GUARDAR) {
  console.log(`--sin-guardar: haría upsert de ${piezas.length} fila(s). Muestra:`);
  console.log(JSON.stringify(piezas.slice(0, 3), null, 2));
} else if (piezas.length) {
  try {
    const n = await upsertPiezas(piezas);
    console.log(`Upsert en radar_piezas: ${n} fila(s).`);
  } catch (e) {
    console.error(`✗ no se pudo escribir en radar_piezas: ${e.message}`);
    process.exit(1); // sin escribir no hay nada útil: aquí sí es un fallo real
  }
}

console.log('── Resumen ──');
console.log(`piezas por fuente: ${JSON.stringify(resumen.porFuente)}`);
console.log(`resultados Apify consumidos: ${resumen.apifyResultados}`);
console.log(`propias medidas: ${resumen.propiasMedidas}`);
console.log(`sensores OK: ${resumen.sensoresOk} · fallidos: ${resumen.sensoresFallidos}`);
// Para el tablero (radar/informe.mjs lee `radar_ultimo_explorar`): qué se midió y cuánto costó.
if (!SIN_GUARDAR) {
  try { await kvGuardar('radar_ultimo_explorar', { cuando: new Date().toISOString(), demo: DEMO, ...resumen }); }
  catch (e) { console.warn(`✗ radar_ultimo_explorar: ${e.message}`); }
}
process.exit(resumen.sensoresOk > 0 ? 0 : 1);
