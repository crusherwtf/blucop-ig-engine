// Genera la publicación del día: elige tipo según el día de la semana, saca contenido
// real de Supabase, renderiza las imágenes (Playwright) y deja todo en cola/.
//
//   node generar.mjs                → tipo automático para hoy
//   node generar.mjs pregunta       → fuerza un tipo (pregunta, pregunta_dificil, sabias,
//                                     psico, esquema, reto, reel, reel_anuncio, motivacion,
//                                     historia_examen)
//   node generar.mjs auto 2026-07-30 → genera para una fecha concreta
import { chromium } from 'playwright';
import { writeFileSync, readFileSync, copyFileSync, existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import {
  RAIZ, sql, rngConSemilla, elegir, leerEstado, guardarEstado,
  hoyMadrid, asegurarDir, ffmpeg, asegurarMedia,
} from './lib/util.mjs';
import * as T from './plantillas.mjs';
import { GANCHOS, CONTEXTO, CTAS, ctaFundadores, hashtagsDelDia, PIE_ENGAGEMENT, GUARDADO, FRASES_MOTIVACION } from './copys.mjs';
import { enCampania, tipoMediodiaCampania, diasParaExamen, datoDelDia, lineaCuentaAtras } from './campania.mjs';

// Lunes→domingo. Desde el 2026-08-03: 4 reels y 3 estáticos por semana.
// Antes era 1 reel de 7, y con 129 publicaciones la cuenta seguía en 15 seguidores: los
// carruseles de texto se enseñan sobre todo a quien ya te sigue, mientras que los reels son
// casi la única superficie de descubrimiento que le queda a Instagram. No se pierde contenido
// (el reel ES una pregunta real, la misma que salía en 'pregunta'), cambia el envoltorio.
const TIPO_POR_DIA = { 1: 'reel', 2: 'estatico', 3: 'reel', 4: 'estatico', 5: 'reel', 6: 'estatico', 0: 'reel' };

// Los tres días estáticos rotan sobre este pozo, en vez de estar clavados a un día fijo.
// Así se pueden probar tipos nuevos sin quitarle sitio a los reels: con 5 tipos y 3 huecos
// por semana, el ciclo completo tarda 5 semanas y cada tipo cae en días distintos.
// `concepto` y `tres_claves` entraron el 2026-08-03 y salen de la tabla `flashcards`.
const POOL_ESTATICO = ['sabias', 'psico', 'esquema', 'concepto', 'tres_claves'];

// Los vídeos base viven en el Escritorio del Mac y, como respaldo, en el bucket
// `ig-posts/media/` (para que el motor también funcione desde GitHub Actions).
const ANUNCIOS = [
  'blucop-anuncio-reels-ig.mp4', 'blucop-anuncio-saas.mp4',
  'blucop-anuncio-cine.mp4', 'blucop-anuncio-ugc.mp4',
];
const VIDEO_DEMO = 'blucop-app-demo.mp4';

// Fondos del post de motivación (IMAGEN desde el 2026-08-11, decisión del usuario: nada
// de vídeo): pozo local de imágenes generadas con ChatGPT (la cuenta del usuario, vía
// navegador Edge — no hay API) en `marca/fondos-ia/`. Se rota por `motiv_idx`; si el pozo
// está vacío se cae a los 6 diseños CSS de plantillas.mjs y el post sale igual. Para
// ampliar el pozo: pedir imágenes 2:3 "dark moody premium, navy + azul eléctrico, centro
// despejado para el texto, sin texto ni letras" y guardarlas en esa carpeta (van al repo:
// el runner de GitHub Actions las necesita en el checkout).
const DIR_FONDOS_IA = path.join(RAIZ, 'marca', 'fondos-ia');

const fecha = process.argv[3] ?? hoyMadrid();
const diaSemana = new Date(fecha + 'T12:00:00').getDay();
const campania = enCampania(fecha);
let tipo = process.argv[2] && process.argv[2] !== 'auto' ? process.argv[2] : TIPO_POR_DIA[diaSemana];

// La franja de tarde llega como pseudo-tipo `tarde` (motor.sh no sabe de campañas):
// en campaña es la cuenta atrás DIARIA al 26-S; el resto del año, motivación alterna.
if (tipo === 'tarde') tipo = campania ? 'cuenta_atras' : 'motivacion';

// Campaña 26-S: mientras dura, el calendario semanal de mediodía se sustituye por el de
// campania.mjs (ganchos cada ~5 días, preguntas oficiales el resto). Al día siguiente del
// examen esta rama deja de entrar y todo vuelve solo al calendario de siempre.
else if (!process.argv[2] || process.argv[2] === 'auto') {
  if (campania) tipo = tipoMediodiaCampania(fecha);
}

// Día estático: se elige por el número de día absoluto, no por el de la semana, para que la
// rotación avance de verdad (si fuese por día de la semana, el martes sería siempre el mismo).
if (tipo === 'estatico') {
  const dias = Math.floor(Date.parse(fecha + 'T12:00:00Z') / 86400000);
  tipo = POOL_ESTATICO[dias % POOL_ESTATICO.length];
}
const rng = rngConSemilla(fecha + tipo);
const estado = await leerEstado();

// Uno de cada cuatro reels es un anuncio ya montado; los otros tres son pregunta en vídeo.
// La proporción importa: solo hay 4 anuncios (ANUNCIOS), así que al 50% se repetirían cada
// dos semanas. Las preguntas en vídeo salen de un pozo de decenas de miles y no se agotan.
// En campaña no hay anuncios enlatados: el gancho del 26-S ya hace de anuncio.
if (tipo === 'reel' && !campania) {
  tipo = estado.reel_idx % 4 === 3 ? 'reel_anuncio' : 'reel';
  estado.reel_idx++;
}

const dir = asegurarDir(path.join(RAIZ, 'cola', `${fecha}-${tipo}`));

// ── Contenido ──────────────────────────────────────────────────────────────
async function traerPregunta({ dificil = false } = {}) {
  const usadas = estado.usadas_preguntas.length
    ? `and p.id not in (${estado.usadas_preguntas.map(id => `'${id}'`).join(',')})` : '';
  const filtro = dificil
    ? `and p.dificultad = 'dificil'`
    : `and p.es_examen_oficial`;
  const filas = await sql(`
    select p.id, p.enunciado, p.explicacion, p.es_examen_oficial, p.anio_examen, p.tema_numero,
           json_agg(json_build_object('texto', r.texto, 'correcta', r.es_correcta) order by r.letra) as opciones
    from preguntas p join respuestas r on r.pregunta_id = p.id
    where p.activo and coalesce(p.entra_en_oposicion, true)
      and coalesce(p.calidad_score_v2, 5) >= 4
      and length(p.enunciado) between 50 and 200 ${filtro} ${usadas}
    group by p.id
    having bool_and(length(r.texto) < 90) and count(*) in (3, 4)
    order by random() limit 1;`);
  const p = filas[0];
  if (!p) throw new Error('Sin preguntas candidatas');
  estado.usadas_preguntas.push(p.id);
  return p;
}

async function traerSabias() {
  const usadas = estado.usadas_sabias.length
    ? `and id not in (${estado.usadas_sabias.map(id => `'${id}'`).join(',')})` : '';
  const filas = await sql(`
    select id, tema_numero, titulo, contenido_md from resumenes
    where tipo = 'conceptos_clave' and oposicion_codigo = 'escala_basica' and activo ${usadas}
    order by random() limit 1;`);
  const f = filas[0];
  if (!f) throw new Error('Sin conceptos clave candidatos');
  // El contenido son "páginas" de 2 bullets separadas por <!-- page -->: elegimos una potente.
  const paginas = f.contenido_md.split('<!-- page -->')
    .map(p => p.trim()).filter(p => p.length > 60 && p.length < 300);
  const pagina = elegir(paginas.length ? paginas : [f.contenido_md.slice(0, 250)], rng);
  const texto = pagina.split('\n').map(l => l.replace(/^-\s*/, '').trim()).filter(Boolean).join(' · ');
  estado.usadas_sabias.push(f.id);
  return { texto, tema: `Tema ${f.tema_numero} · ${f.titulo.replace(/^Conceptos clave\s*[\d.]*\s*/i, '')}` };
}

// Las flashcards (`concepto_titulo` → `respuesta_texto`) ya vienen en formato pregunta/respuesta,
// así que sirven tal cual. Se filtra por longitud para que quepa en el lienzo sin recortar sentido.
async function traerConcepto() {
  const usadas = estado.usadas_conceptos.length
    ? `and id not in (${estado.usadas_conceptos.map(id => `'${id}'`).join(',')})` : '';
  const filas = await sql(`
    select id, concepto_titulo, respuesta_texto, norma_referencia, tema_numero
    from flashcards
    where activo and coalesce(validada, true)
      and length(concepto_titulo) between 12 and 70
      and length(respuesta_texto) between 60 and 320 ${usadas}
    order by random() limit 1;`);
  const f = filas[0];
  if (!f) throw new Error('Sin conceptos candidatos');
  estado.usadas_conceptos.push(f.id);
  return {
    titulo: f.concepto_titulo.trim(),
    respuesta: f.respuesta_texto.trim(),
    norma: (f.norma_referencia ?? '').trim(),
    tema: f.tema_numero,
  };
}

const TITULARES_CLAVES = [
  'Lo que no puedes fallar',
  'Tres que caen y se olvidan',
  'Repaso de 30 segundos',
  'Si te sabes estas tres, vas bien',
];

// Tres flashcards del MISMO subtema: el valor del post está en que las tres vayan juntas.
async function traerTresClaves() {
  // Las tres van del MISMO subtema, no solo del mismo tema: si no, salen tres claves que no
  // pegan entre sí bajo un titular que solo describe a una (pasó con el tema 19: titular de
  // armas y claves de resistencia y desórdenes).
  // Sin CTE a propósito: `ig_sql` solo acepta consultas que empiecen por SELECT.
  const filas = await sql(`
    select f.id, f.concepto_titulo, f.respuesta_texto, f.tema_numero, f.subtema_codigo
    from flashcards f
    where f.activo and coalesce(f.validada, true)
      and length(f.concepto_titulo) between 12 and 58
      and length(f.respuesta_texto) between 50 and 190
      and f.subtema_codigo = (
        select subtema_codigo from flashcards
        where activo and coalesce(validada, true) and subtema_codigo is not null
          and length(concepto_titulo) between 12 and 58
          and length(respuesta_texto) between 50 and 190
        group by subtema_codigo having count(*) >= 3
        order by random() limit 1)
    order by random() limit 10;`);
  if (filas.length < 3) throw new Error('Sin subtema con 3 conceptos candidatos');

  // Dentro de un subtema hay flashcards que dicen casi lo mismo con otro título (dos claves
  // repitiendo "la soberanía reside en el pueblo español" quedaba fatal). Se piden 10 y se
  // eligen 3 que no se solapen: si comparten más de la mitad de las palabras largas, fuera.
  const palabras = s => new Set(String(s).toLowerCase().normalize('NFD')
    .replace(/[̀-ͯ]/g, '').match(/[a-z]{5,}/g) ?? []);
  const solapan = (a, b) => {
    const [x, y] = [palabras(a), palabras(b)];
    if (!x.size || !y.size) return false;
    const comunes = [...x].filter(p => y.has(p)).length;
    return comunes / Math.min(x.size, y.size) > 0.5;
  };
  const elegidas = [];
  for (const f of filas) {
    if (elegidas.some(e => solapan(e.respuesta_texto, f.respuesta_texto))) continue;
    elegidas.push(f);
    if (elegidas.length === 3) break;
  }
  // Si el subtema entero es repetitivo, se completa con lo que haya antes que fallar.
  for (const f of filas) { if (elegidas.length === 3) break; if (!elegidas.includes(f)) elegidas.push(f); }
  filas.length = 0;
  filas.push(...elegidas);
  // El titular NO sale de `resumenes`: su numeración de subtemas no coincide con la de
  // `flashcards`, así que el título acababa prometiendo otra materia (salió "Economía y
  // Hacienda" encabezando tres claves sobre el Gobierno). Mejor un titular neutro y honesto
  // que uno concreto y equivocado: lo que da valor al post son las tres claves.
  filas.forEach(f => estado.usadas_conceptos.push(f.id));
  return {
    tema: filas[0].tema_numero,
    titulo: elegir(TITULARES_CLAVES, rng),
    claves: filas.map(f => ({ titulo: f.concepto_titulo.trim(), respuesta: f.respuesta_texto.trim() })),
  };
}

async function traerEsquema() {
  const usadas = estado.usadas_esquemas.length
    ? `and numero not in (${estado.usadas_esquemas.join(',')})` : '';
  const filas = await sql(`
    select numero, titulo, apartados from esquemas where activo ${usadas}
    order by random() limit 1;`);
  const f = filas[0];
  if (!f) throw new Error('Sin esquemas candidatos');
  // Cogemos los nodos estrella (lo esencial) del mapa, aplanando el árbol.
  const puntos = [];
  (function bajar(nodos) {
    for (const n of nodos ?? []) {
      if (n.titulo && (n.star || puntos.length < 3) && n.titulo.length < 150) puntos.push(n.titulo);
      bajar(n.hijos);
      if (puntos.length >= 6) return;
    }
  })(Array.isArray(f.apartados) ? f.apartados.flatMap(a => a.mapa?.hijos ?? []) : []);
  estado.usadas_esquemas.push(f.numero);
  return { titulo: f.titulo, puntos: puntos.slice(0, 6) };
}

function generarPsico() {
  const n0 = 2 + Math.floor(rng() * 7);
  const variantes = [
    () => { const d = 3 + Math.floor(rng() * 6), d2 = 2 + Math.floor(rng() * 3);
      const s = [n0]; for (let i = 0; i < 4; i++) s.push(s.at(-1) + d + i * d2);
      return { serie: s.slice(0, 4), solucion: s[4],
        regla: 'La diferencia crece en cada salto',
        desarrollo: `Sumas ${d}, luego ${d + d2}, luego ${d + 2 * d2}… La diferencia aumenta de ${d2} en ${d2}: el siguiente es ${s[4]}.` }; },
    () => { const s = [n0, n0 + 1]; for (let i = 0; i < 3; i++) s.push(s.at(-1) + s.at(-2));
      return { serie: s.slice(0, 4), solucion: s[4],
        regla: 'Cada término es la suma de los dos anteriores',
        desarrollo: `${s[2]} = ${s[0]} + ${s[1]}, ${s[3]} = ${s[1]} + ${s[2]}… El siguiente: ${s[2]} + ${s[3]} = ${s[4]}.` }; },
    () => { const a = 2 + Math.floor(rng() * 3); const s = [n0];
      for (let i = 0; i < 4; i++) s.push(s.at(-1) * a - 1);
      return { serie: s.slice(0, 4), solucion: s[4],
        regla: `Multiplica por ${a} y resta 1`,
        desarrollo: `${s[0]}×${a}−1=${s[1]}, ${s[1]}×${a}−1=${s[2]}… Aplicando la regla: ${s[3]}×${a}−1 = ${s[4]}.` }; },
  ];
  return { enunciado: '¿Qué número sigue la serie?', ...elegir(variantes, rng)() };
}

// ── Render ─────────────────────────────────────────────────────────────────
async function renderizar(paginasHtml, nombres, { ancho = 1080, alto = 1350, formato = 'jpeg' } = {}) {
  const navegador = await chromium.launch();
  const pagina = await navegador.newPage({ viewport: { width: ancho, height: alto }, deviceScaleFactor: 1 });
  const rutas = [];
  for (let i = 0; i < paginasHtml.length; i++) {
    await pagina.setContent(paginasHtml[i], { waitUntil: 'networkidle' });
    const ruta = path.join(dir, nombres[i]);
    await pagina.screenshot(formato === 'png'
      ? { path: ruta, omitBackground: true }
      : { path: ruta, type: 'jpeg', quality: 92 });
    rutas.push(ruta);
  }
  await navegador.close();
  return rutas;
}

// Fondo del post: pozo de imágenes IA (`marca/fondos-ia/`) rotando por índice; si el pozo
// no existe (o va vacío), cae a los diseños CSS de plantillas.mjs y la pieza sale igual.
function fondoRotado(idx) {
  const fondosIA = existsSync(DIR_FONDOS_IA)
    ? readdirSync(DIR_FONDOS_IA).filter(f => /\.(jpe?g|png)$/i.test(f)).sort() : [];
  if (!fondosIA.length) {
    const variante = idx % T.NUM_FONDOS_MOTIVACION;
    return { opciones: { variante }, etiquetaFondo: `css:${variante}` };
  }
  const f = fondosIA[idx % fondosIA.length];
  const mime = /\.png$/i.test(f) ? 'image/png' : 'image/jpeg';
  return {
    opciones: { fondoB64: `data:${mime};base64,` + readFileSync(path.join(DIR_FONDOS_IA, f)).toString('base64') },
    etiquetaFondo: `ia:${f}`,
  };
}

function guardarMeta(meta) {
  writeFileSync(path.join(dir, 'meta.json'), JSON.stringify({ fecha, tipo, ...meta }, null, 2));
  writeFileSync(path.join(dir, 'caption.txt'), meta.caption);
}

async function plazasFundador() {
  try { const r = await sql('select fundadores_restantes() as n;'); return r[0]?.n; }
  catch { return null; }
}

// Estructura fija del caption (lo que mejor funciona en este nicho):
//   1. gancho corto           → es lo único que se ve antes del "… más"
//   2. contexto               → la razón para quedarse
//   3. pregunta abierta       → comentarios
//   4. CTA de guardado        → guardados (la señal que más alarga la vida del post)
function montarCaption(gancho, extra = '') {
  const clave = tipo.startsWith('reel') ? 'reel' : tipo;
  // En campaña, TODOS los captions llevan la línea de cuenta atrás al 26-S.
  const cuentaAtras = campania ? lineaCuentaAtras(fecha) : '';
  // Ojo: los bloques se separan con línea en blanco, así que se montan aparte y
  // se filtran DESPUÉS (un filter(Boolean) sobre las líneas se comería los saltos).
  return [
    gancho,
    [cuentaAtras, extra, elegir(CONTEXTO[clave] ?? [], rng)].filter(Boolean).join('\n'),
    [PIE_ENGAGEMENT[clave], GUARDADO[clave]].filter(Boolean).join('\n'),
  ].filter(Boolean).join('\n\n');
}

// ── Tipos ──────────────────────────────────────────────────────────────────
const plazas = await plazasFundador();
const bloqueFinal = [elegir(CTAS, rng), ctaFundadores(plazas), '', hashtagsDelDia(rng)].filter(Boolean).join('\n');

// Todos los carruseles cierran con la misma slide: pide guardar y compartir. Es la que
// convierte una visita en un guardado, y el guardado es lo que mantiene vivo el post.
const CIERRE = 'z-cierre.jpg';
const conCierre = (slides) => [...slides, CIERRE];

if (tipo === 'pregunta' || tipo === 'pregunta_dificil') {
  const dificil = tipo === 'pregunta_dificil';
  const p = await traerPregunta({ dificil });
  await renderizar(
    [T.slidePregunta(p, { dificil }), T.slideRespuesta(p), T.slideCierre('pregunta', { plazas, dato: '60.070 preguntas como esta' })],
    ['1-pregunta.jpg', '2-respuesta.jpg', CIERRE]);
  const letras = ['A', 'B', 'C', 'D'];
  const correcta = p.opciones.findIndex(o => o.correcta);
  guardarMeta({
    formato: 'carrusel', slides: conCierre(['1-pregunta.jpg', '2-respuesta.jpg']),
    respuesta_correcta: correcta >= 0 ? letras[correcta] : null,
    caption: montarCaption(elegir(GANCHOS[tipo], rng)) + '\n\n' + bloqueFinal,
  });

} else if (tipo === 'sabias') {
  const dato = await traerSabias();
  await renderizar([T.slideSabias(dato), T.slideCierre('sabias', { plazas, dato: 'temario completo y resúmenes' })],
    ['1-sabias.jpg', CIERRE]);
  guardarMeta({ formato: 'carrusel', slides: conCierre(['1-sabias.jpg']),
    caption: montarCaption(elegir(GANCHOS.sabias, rng)) + '\n\n' + bloqueFinal });

} else if (tipo === 'psico') {
  const reto = generarPsico();
  await renderizar([T.slidePsico(reto), T.slidePsicoSolucion(reto), T.slideCierre('psico', { plazas, dato: '10.586 psicotécnicos con solución' })],
    ['1-psico.jpg', '2-solucion.jpg', CIERRE]);
  guardarMeta({ formato: 'carrusel', slides: conCierre(['1-psico.jpg', '2-solucion.jpg']),
    respuesta_correcta: String(reto.solucion),
    caption: montarCaption(elegir(GANCHOS.psico, rng)) + '\n\n' + bloqueFinal });

} else if (tipo === 'concepto') {
  const c = await traerConcepto();
  await renderizar([T.slideConcepto(c), T.slideConceptoRespuesta(c), T.slideCierre('concepto', { plazas, dato: '3.891 conceptos con su definición' })],
    ['1-concepto.jpg', '2-respuesta.jpg', CIERRE]);
  guardarMeta({ formato: 'carrusel', slides: conCierre(['1-concepto.jpg', '2-respuesta.jpg']),
    caption: montarCaption(elegir(GANCHOS.concepto, rng)) + '\n\n' + bloqueFinal });

} else if (tipo === 'tres_claves') {
  const t = await traerTresClaves();
  await renderizar([T.slideTresClaves(t), T.slideCierre('tres_claves', { plazas, dato: 'el temario completo, tema a tema' })],
    ['1-claves.jpg', CIERRE]);
  guardarMeta({ formato: 'carrusel', slides: conCierre(['1-claves.jpg']),
    caption: montarCaption(elegir(GANCHOS.tres_claves, rng), `📚 Tema ${t.tema}`) + '\n\n' + bloqueFinal });

} else if (tipo === 'esquema') {
  const esq = await traerEsquema();
  await renderizar([T.slideEsquema(esq), T.slideCierre('esquema', { plazas, dato: '330 esquemas más (BluKeys)' })],
    ['1-esquema.jpg', CIERRE]);
  guardarMeta({ formato: 'carrusel', slides: conCierre(['1-esquema.jpg']),
    caption: montarCaption(elegir(GANCHOS.esquema, rng)) + '\n\n' + bloqueFinal });

} else if (tipo === 'reto') {
  await renderizar([T.slideReto(plazas ?? '⏳'), T.slideCierre('reto', { plazas, dato: 'simulacros con nota real /10' })],
    ['1-reto.jpg', CIERRE]);
  guardarMeta({ formato: 'carrusel', slides: conCierre(['1-reto.jpg']),
    caption: montarCaption(elegir(GANCHOS.reto, rng)) + '\n\n' + bloqueFinal });

} else if (tipo === 'reel') {
  // Pregunta real sobre vídeo de la app: overlay 0-7s pregunta, 7-10s respuesta + CTA.
  const videoDemo = await asegurarMedia(VIDEO_DEMO);
  if (!videoDemo) throw new Error(`Falta el vídeo demo: ${VIDEO_DEMO} (ni en el Escritorio ni en ig-posts/media/)`);
  const p = await traerPregunta({});
  const [ovP, ovR] = await renderizar(
    [T.overlayReelPregunta(p, { dias: campania ? diasParaExamen(fecha) : null }), T.overlayReelRespuesta(p)],
    ['overlay-pregunta.png', 'overlay-respuesta.png'],
    { alto: 1920, formato: 'png' });
  const salida = path.join(dir, 'reel.mp4');
  ffmpeg(`-stream_loop -1 -i "${videoDemo}" -i "${ovP}" -i "${ovR}" -f lavfi -i anullsrc=r=44100:cl=stereo \
    -filter_complex "[0:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,eq=brightness=-0.12:saturation=0.85,gblur=sigma=6,drawbox=c=black@0.38:t=fill[v0];\
[v0][1:v]overlay=0:0:enable='between(t,0,7)'[v1];[v1][2:v]overlay=0:0:enable='between(t,7,10)'[v2]" \
    -map "[v2]" -map 3:a -t 10 -r 30 -c:v libx264 -pix_fmt yuv420p -preset medium -crf 20 -c:a aac -shortest "${salida}"`);
  guardarMeta({ formato: 'reel', video: 'reel.mp4',
    caption: montarCaption(elegir(GANCHOS.pregunta, rng)) + '\n\n' + bloqueFinal });

} else if (tipo === 'motivacion') {
  // Reel de tarde (días alternos): una frase de mentalidad en grande sobre b-roll del
  // anuncio cinematográfico o sobre el lienzo de marca. Es la pata emocional del
  // calendario (todo lo demás es técnico) y va en reel porque es la única superficie
  // con distribución a no-seguidores (métricas del 9-ago: alcance 45 vs 5).
  const libres = FRASES_MOTIVACION.map((_, i) => i).filter(i => !estado.usadas_frases.includes(i));
  if (!libres.length) { estado.usadas_frases = []; libres.push(...FRASES_MOTIVACION.map((_, i) => i)); }
  const idxFrase = elegir(libres, rng);
  estado.usadas_frases.push(idxFrase);
  const frase = FRASES_MOTIVACION[idxFrase];

  const { opciones, etiquetaFondo } = fondoRotado(estado.motiv_idx++);
  await renderizar([T.slideMotivacion(frase, opciones)], ['1-motivacion.jpg']);
  guardarMeta({ formato: 'imagen', slides: ['1-motivacion.jpg'], frase, fondo: etiquetaFondo,
    caption: montarCaption(elegir(GANCHOS.motivacion, rng)) + '\n\n' + bloqueFinal });

} else if (tipo === 'reel_anuncio') {
  const candidatos = (await Promise.all(ANUNCIOS.map(asegurarMedia))).filter(Boolean);
  if (!candidatos.length) throw new Error('No hay anuncios MP4 (ni en el Escritorio ni en ig-posts/media/)');
  const video = candidatos[estado.reel_idx % candidatos.length];
  copyFileSync(video, path.join(dir, 'reel.mp4'));
  guardarMeta({ formato: 'reel', video: 'reel.mp4', origen: path.basename(video),
    caption: montarCaption(elegir(GANCHOS.reel, rng)) + '\n\n' + bloqueFinal });

} else if (tipo === 'repaso_oficial') {
  // Campaña 26-S: pregunta LITERAL de un examen oficial, con año y tema a la vista.
  const p = await traerPregunta({});
  const anio = p.anio_examen ?? 'anterior';
  await renderizar(
    [T.slidePregunta(p, { insigniaOverride: `EXAMEN OFICIAL ${anio} · LITERAL` }), T.slideRespuesta(p),
     T.slideCierre('repaso_oficial', { plazas, dato: 'los 5 exámenes oficiales en PDF: blucop.es/examenes' })],
    ['1-pregunta.jpg', '2-respuesta.jpg', CIERRE]);
  const letras = ['A', 'B', 'C', 'D'];
  const correcta = p.opciones.findIndex(o => o.correcta);
  const extra = `📅 Examen oficial ${anio}${p.tema_numero ? ` · Tema ${p.tema_numero}` : ''}. Así lo preguntó el tribunal.`;
  guardarMeta({
    formato: 'carrusel', slides: conCierre(['1-pregunta.jpg', '2-respuesta.jpg']),
    respuesta_correcta: correcta >= 0 ? letras[correcta] : null, anio_examen: p.anio_examen,
    caption: montarCaption(elegir(GANCHOS.repaso_oficial, rng), extra) + '\n\n' + bloqueFinal,
  });

} else if (tipo === 'cuenta_atras') {
  // Campaña 26-S (tarde, DIARIA): número gigante de días restantes + el dato útil del día.
  // El fondo sale del mismo pozo IA que motivación, rotando por motiv_idx.
  const dias = diasParaExamen(fecha);
  const dato = datoDelDia(fecha);
  const { opciones, etiquetaFondo } = fondoRotado(estado.motiv_idx++);
  await renderizar([T.slideCuentaAtras(dias, dato, opciones)], ['1-cuenta-atras.jpg']);
  guardarMeta({ formato: 'imagen', slides: ['1-cuenta-atras.jpg'], dias, dato: dato.t, fondo: etiquetaFondo,
    caption: montarCaption(elegir(GANCHOS.cuenta_atras, rng)) + '\n\n' + bloqueFinal });

} else if (tipo === 'gancho_examen') {
  // Campaña 26-S: el anuncio de conversión — "el examen resuelto el mismo día" + los PDF.
  const dias = diasParaExamen(fecha);
  await renderizar(
    [T.slideGanchoPortada(dias), T.slideGanchoPdfs(),
     T.slideCierre('gancho_examen', { plazas, dato: 'exámenes oficiales en PDF gratis: blucop.es/examenes' })],
    ['1-gancho.jpg', '2-pdfs.jpg', CIERRE]);
  guardarMeta({ formato: 'carrusel', slides: conCierre(['1-gancho.jpg', '2-pdfs.jpg']), dias,
    caption: montarCaption(elegir(GANCHOS.gancho_examen, rng)) + '\n\n' + bloqueFinal });

} else if (tipo === 'lo_que_mas_cae') {
  // Campaña 26-S: ranking REAL de temas por preguntas en los 5 exámenes oficiales.
  // Datos vivos del banco (nada inventado): se cuentan al generar.
  const ranking = await sql(`
    select p.tema_numero as tema, count(*)::int as n, coalesce(max(e.titulo), '') as titulo
    from preguntas p left join esquemas e on e.numero = p.tema_numero
    where p.es_examen_oficial and p.oposicion_codigo = 'escala_basica' and p.tema_numero is not null
    group by p.tema_numero order by n desc, p.tema_numero limit 5;`);
  const totalFilas = await sql(`
    select count(*)::int as total from preguntas
    where es_examen_oficial and oposicion_codigo = 'escala_basica';`);
  if (ranking.length < 3) throw new Error('Sin datos suficientes para el ranking de temas');
  await renderizar(
    [T.slideLoQueMasCae({ ranking, total: totalFilas[0]?.total ?? 500 }),
     T.slideCierre('lo_que_mas_cae', { plazas, dato: 'los 5 exámenes oficiales en PDF: blucop.es/examenes' })],
    ['1-ranking.jpg', CIERRE]);
  guardarMeta({ formato: 'carrusel', slides: conCierre(['1-ranking.jpg']), ranking,
    caption: montarCaption(elegir(GANCHOS.lo_que_mas_cae, rng)) + '\n\n' + bloqueFinal });

} else if (tipo === 'historia_examen') {
  // HISTORIA semanal (1080x1920, stories): "el 26-S publicamos el examen oficial resuelto".
  // No va en el calendario diario: la lanza su propio flujo semanal (historia-semanal.yml).
  // Las stories no llevan caption en la API; el texto de meta.json es solo para el registro
  // (y para que el respaldo del feed publique algo con sentido si algún día hiciera falta).
  const dias = diasParaExamen(fecha);
  const { opciones, etiquetaFondo } = fondoRotado(estado.hist_idx ?? 0);
  estado.hist_idx = (estado.hist_idx ?? 0) + 1;
  await renderizar([T.slideHistoriaExamen(dias, opciones)], ['1-historia.jpg'], { alto: 1920 });
  const texto = dias > 0
    ? `El 26-S publicamos el examen oficial de Escala Básica RESUELTO, el mismo día. Gratis en blucop.es/examenes.`
    : `El examen oficial de Escala Básica, resuelto pregunta a pregunta. Gratis en blucop.es/examenes.`;
  guardarMeta({ formato: 'historia', slides: ['1-historia.jpg'], dias, fondo: etiquetaFondo, caption: texto });

} else {
  throw new Error(`Tipo desconocido: ${tipo}`);
}

await guardarEstado(estado);
console.log(dir);
