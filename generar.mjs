// Genera la publicación del día: elige tipo según el día de la semana, saca contenido
// real de Supabase, renderiza las imágenes (Playwright) y deja todo en cola/.
//
//   node generar.mjs                → tipo automático para hoy
//   node generar.mjs pregunta       → fuerza un tipo (pregunta, pregunta_dificil, sabias,
//                                     psico, esquema, reto, reel, reel_anuncio)
//   node generar.mjs auto 2026-07-30 → genera para una fecha concreta
import { chromium } from 'playwright';
import { writeFileSync, readFileSync, copyFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import {
  RAIZ, sql, rngConSemilla, elegir, leerEstado, guardarEstado,
  hoyMadrid, asegurarDir, ffmpeg, asegurarMedia,
} from './lib/util.mjs';
import * as T from './plantillas.mjs';
import { GANCHOS, CONTEXTO, CTAS, ctaFundadores, hashtagsDelDia, PIE_ENGAGEMENT, GUARDADO } from './copys.mjs';

// Lunes→domingo. Desde el 2026-08-03: 4 reels y 3 estáticos por semana.
// Antes era 1 reel de 7, y con 129 publicaciones la cuenta seguía en 15 seguidores: los
// carruseles de texto se enseñan sobre todo a quien ya te sigue, mientras que los reels son
// casi la única superficie de descubrimiento que le queda a Instagram. No se pierde contenido
// (el reel ES una pregunta real, la misma que salía en 'pregunta'), cambia el envoltorio.
const TIPO_POR_DIA = { 1: 'reel', 2: 'sabias', 3: 'reel', 4: 'psico', 5: 'reel', 6: 'esquema', 0: 'reel' };

// Los vídeos base viven en el Escritorio del Mac y, como respaldo, en el bucket
// `ig-posts/media/` (para que el motor también funcione desde GitHub Actions).
const ANUNCIOS = [
  'blucop-anuncio-reels-ig.mp4', 'blucop-anuncio-saas.mp4',
  'blucop-anuncio-cine.mp4', 'blucop-anuncio-ugc.mp4',
];
const VIDEO_DEMO = 'blucop-app-demo.mp4';

const fecha = process.argv[3] ?? hoyMadrid();
const diaSemana = new Date(fecha + 'T12:00:00').getDay();
let tipo = process.argv[2] && process.argv[2] !== 'auto' ? process.argv[2] : TIPO_POR_DIA[diaSemana];
const rng = rngConSemilla(fecha + tipo);
const estado = await leerEstado();

// Uno de cada cuatro reels es un anuncio ya montado; los otros tres son pregunta en vídeo.
// La proporción importa: solo hay 4 anuncios (ANUNCIOS), así que al 50% se repetirían cada
// dos semanas. Las preguntas en vídeo salen de un pozo de decenas de miles y no se agotan.
if (tipo === 'reel') {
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
    select p.id, p.enunciado, p.explicacion, p.es_examen_oficial, p.anio_examen,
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
  // Ojo: los bloques se separan con línea en blanco, así que se montan aparte y
  // se filtran DESPUÉS (un filter(Boolean) sobre las líneas se comería los saltos).
  return [
    gancho,
    [extra, elegir(CONTEXTO[clave] ?? [], rng)].filter(Boolean).join('\n'),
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
    [T.overlayReelPregunta(p), T.overlayReelRespuesta(p)],
    ['overlay-pregunta.png', 'overlay-respuesta.png'],
    { alto: 1920, formato: 'png' });
  const salida = path.join(dir, 'reel.mp4');
  ffmpeg(`-stream_loop -1 -i "${videoDemo}" -i "${ovP}" -i "${ovR}" -f lavfi -i anullsrc=r=44100:cl=stereo \
    -filter_complex "[0:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,eq=brightness=-0.12:saturation=0.85,gblur=sigma=6,drawbox=c=black@0.38:t=fill[v0];\
[v0][1:v]overlay=0:0:enable='between(t,0,7)'[v1];[v1][2:v]overlay=0:0:enable='between(t,7,10)'[v2]" \
    -map "[v2]" -map 3:a -t 10 -r 30 -c:v libx264 -pix_fmt yuv420p -preset medium -crf 20 -c:a aac -shortest "${salida}"`);
  guardarMeta({ formato: 'reel', video: 'reel.mp4',
    caption: montarCaption(elegir(GANCHOS.pregunta, rng)) + '\n\n' + bloqueFinal });

} else if (tipo === 'reel_anuncio') {
  const candidatos = (await Promise.all(ANUNCIOS.map(asegurarMedia))).filter(Boolean);
  if (!candidatos.length) throw new Error('No hay anuncios MP4 (ni en el Escritorio ni en ig-posts/media/)');
  const video = candidatos[estado.reel_idx % candidatos.length];
  copyFileSync(video, path.join(dir, 'reel.mp4'));
  guardarMeta({ formato: 'reel', video: 'reel.mp4', origen: path.basename(video),
    caption: montarCaption(elegir(GANCHOS.reel, rng)) + '\n\n' + bloqueFinal });

} else {
  throw new Error(`Tipo desconocido: ${tipo}`);
}

await guardarEstado(estado);
console.log(dir);
