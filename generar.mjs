// Genera la publicación del día: elige tipo según el día de la semana, saca contenido
// real de Supabase, renderiza las imágenes (Playwright) y deja todo en cola/.
//
//   node generar.mjs                → tipo automático para hoy
//   node generar.mjs pregunta       → fuerza un tipo. Calendario actual: reel, reel_que_es,
//                                     reel_psico y, en su franja, reel_concepto. Forzables:
//                                     reel_trampa, test_5, repaso_tema, reel_anuncio y, por la tarde,
//                                     reel_duelo / reel_numero. Forzables: reel_dato (fuera del
//                                     calendario desde 2026-10-10) y datos (carrusel antiguo).
//   node generar.mjs tarde          → pseudo-tipo de la franja de tarde: reel_duelo (día par) o
//                                     reel_numero (día impar); en campaña, cuenta_atras.
//                                     Antiguos (fuera del calendario): pregunta, pregunta_dificil,
//                                     sabias, psico, esquema, reto, concepto, tres_claves,
//                                     motivacion, historia_examen, repaso_oficial…
//   node generar.mjs auto 2026-07-30 → genera para una fecha concreta
import { chromium } from 'playwright';
import { writeFileSync, readFileSync, copyFileSync, existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import {
  RAIZ, sql, rngConSemilla, elegir, leerEstado, guardarEstado, kvLeer,
  hoyMadrid, asegurarDir, ffmpeg, asegurarMedia,
} from './lib/util.mjs';
import * as T from './plantillas.mjs';
import { reelPregunta, lineaDeTiempo, textoVozPregunta, textoVozExplicacion, RE_TRAMPA,
  reelDuelo, lineaDeTiempoDuelo, textosVozDuelo, reelDato, lineaDeTiempoDato, prepararDato,
  reelNumero, lineaDeTiempoNumero, textoVozPreguntaVF, textoVozRevelacionVF,
  reelConcepto, lineaDeTiempoConcepto, reelQueEs, lineaDeTiempoQueEs, reelDuda, lineaDeTiempoDuda, reelDentro, lineaDeTiempoDentro } from './plantillas-reel.mjs';
import { DUELOS } from './duelos.mjs';
import { reelSiNo, lineaDeTiempoSiNo, reelRuleta, lineaDeTiempoRuleta } from './plantillas-v2.mjs';
import { reelTest, lineaDeTiempoTest, reelVF, lineaDeTiempoVF, reelDuelo2, lineaDeTiempoDuelo2, reelDato2, lineaDeTiempoDato2,
  reelConcepto2, lineaDeTiempoConcepto2, reelDentro2, lineaDeTiempoDentro2 } from './plantillas-v2b.mjs';
// Banco de «El concepto del día»: citas LITERALES de ley_articulos (BOE), validadas con
// `node validar-conceptos.mjs` antes de entrar en el repo.
const CONCEPTOS = JSON.parse(readFileSync(new URL('./conceptos.json', import.meta.url), 'utf8'));
// Banco de «¿Sabrías decir qué…?»: sale del Laboratorio de la web con tools/extraer-que-es.mts.
const QUE_ES = JSON.parse(readFileSync(new URL('./que-es.json', import.meta.url), 'utf8'));
// Banco de «La duda del opositor»: dudas reales con respuesta y cita LITERAL (validar-dudas.mjs).
const DUDAS = JSON.parse(readFileSync(new URL('./dudas.json', import.meta.url), 'utf8'));
// Banco de «La policía por dentro»: una unidad por pieza, citas de la Orden INT/859/2023
// (validar-dentro.mjs) e ilustraciones en marca/policia-dentro/<id>.webp.
const DENTRO = JSON.parse(readFileSync(new URL('./dentro.json', import.meta.url), 'utf8'));
import { DATOS_OPOSICION } from './datos_oposicion.mjs';
import { sintetizarSecuencia, duracionAudio, capturarFotogramas, montarReel, audio } from './lib/reel.mjs';
import { GANCHOS, CONTEXTO, CTAS, ctaFundadores, hashtagsDelDia, PIE_ENGAGEMENT, GUARDADO, FRASES_MOTIVACION } from './copys.mjs';
import { enCampania, tipoMediodiaCampania, diasParaExamen, datoDelDia, lineaCuentaAtras } from './campania.mjs';

// Lunes→domingo. CALENDARIO DESDE EL 2026-10-08 (análisis del nicho del 8-oct).
// Lo que había (reel mudo de 10 s con texto fijo + carruseles de 2 slides + frase de
// motivación) llevaba diez semanas en 20-50 de alcance, 0 guardados y 0 envíos. Lo que
// funciona en las cuentas del nicho con 8-10K seguidores (8-30K visualizaciones por reel):
// reels con voz y ritmo (sonido original, no mudo), contenido de examen con cronómetro,
// DATOS reales de la oposición (qué cae, cuánto, rankings) y carruseles largos que la
// gente guarda para repasar. El algoritmo de 2026 pondera tiempo de visionado, envíos por
// DM y guardados; los hashtags ya casi no reparten.
//
//   L  reel        pregunta oficial ANIMADA: cronómetro, voz, música, respuesta y por qué
//   M  reel_duda   «La duda del opositor» (desde 2026-10-23; antes el carrusel test_5)
//   X  reel_que_es «¿Sabrías decir qué…?» (desde 2026-10-23; antes reel_trampa)
//   J  reel_psico  psicotécnico contrarreloj (pasó aquí el 2026-10-10 desde la tarde)
//   V  reel_duda   «La duda del opositor» (desde 2026-10-23)
//   S  reel_que_es «¿Sabrías decir qué…?» (desde 2026-10-23; antes repaso_tema)
//   D  reel_dentro «La policía por dentro» (desde 2026-10-23; antes reel de pregunta)
//
// 2026-10-10 (decisión del usuario): la TARDE es DIARIA y alterna dos reels, ver `tarde` más
// abajo: «NO LO CONFUNDAS» (reel_duelo, banco: duelos.mjs) y «EL NÚMERO» (reel_numero, una cifra
// o plazo gigante + pregunta del banco). El reel «EL DATO» (reel_dato: plazas y datos públicos
// de la oposición) sale del calendario porque no es sostenible de mantener; el tipo y el
// carrusel `datos` siguen existiendo y se pueden forzar a mano. reel_psico, que era la tarde
// de días alternos, pasa al mediodía del jueves; el domingo vuelve a ser un reel de pregunta.
//
// 2026-10-23 (análisis de 30 días): los carruseles test_5 y repaso_tema se quedaban en 6-22 de
// alcance con 0 guardados, frente a 50-160 del reel de pregunta → martes y sábado pasan a reel.
// Siguen siendo forzables a mano. «El concepto del día» va en su propia franja (serie-concepto.mjs).
// Miércoles y sábado: «¿Sabrías decir qué…?» (reel_que_es), quiz visual con las ilustraciones del
// Laboratorio; sustituye al reel_trampa del miércoles (24-40 de alcance), que sigue forzable.
// Martes y viernes: «La duda del opositor» (reel_duda), el formato que más se ve en TikTok en el
// nicho (análisis de cuentas ajenas del 23-oct: dudas reales respondidas, 130K-800K).
// Domingo: «La policía por dentro» (reel_dentro), unidades y la Escuela de Ávila (mismo análisis).
// 2026-12-30: entran los formatos v2 (plantillas-v2.mjs: «¿Sí o no?» y «Páralo en la correcta»),
// 10 s y con el gancho ya en el fotograma 0. Sustituyen a lo que peor rendía a mediodía
// (reel_que_es 37 de alcance, reel_psico 55, reel 95). Antes: 1 reel, 2 reel_duda, 3 reel_que_es,
// 4 reel_psico, 5 reel_duda, 6 reel_que_es, 0 reel_dentro.
const TIPO_POR_DIA = { 1: 'reel_sino', 2: 'reel_ruleta', 3: 'reel_sino', 4: 'reel_duda', 5: 'reel_ruleta', 6: 'reel_sino', 0: 'reel_dentro' };
// Los días v2 no los cambia el radar: aún no los conoce y los sustituiría por un tipo antiguo.
const TIPOS_V2 = ['reel_sino', 'reel_ruleta'];
// Segunda tanda de plantillas v2 (plantillas-v2b.mjs): los formatos de siempre con el diseño nuevo.
// Solo salen así los tipos apuntados en V2_EN_VIVO (o todos con IG_V2=1, que es como se montan las
// muestras). Quitar un tipo de la lista lo devuelve al diseño antiguo, que sigue entero más abajo.
const V2_EN_VIVO = ['reel', 'reel_trampa', 'reel_psico', 'reel_que_es', 'reel_numero', 'reel_duelo', 'reel_dato', 'reel_concepto', 'reel_duda', 'reel_dentro'];   // visto bueno del usuario: 30-dic-2026
const esV2 = t => process.env.IG_V2 === '1' || V2_EN_VIVO.includes(t);

// Los tipos antiguos (sabias, psico, esquema, concepto, tres_claves, motivacion, reto…)
// siguen existiendo y se pueden forzar a mano (`node generar.mjs sabias`), pero ya no
// entran en el calendario automático.
// POOL_ESTATICO es el pool de los días `estatico` (solo CARRUSELES): `datos` sigue ahí aunque
// el jueves ya sea el reel `reel_dato`, porque este pool no admite reels.
const POOL_ESTATICO = ['test_5', 'datos', 'repaso_tema'];

// Carrusel `datos` y reel `reel_dato`: rotan sobre estos tres modos (estado.datos_idx). El reel
// añade un cuarto, `publico`, cuando datos_oposicion.mjs deja de estar vacío.
const MODOS_DATOS = ['mas', 'tema', 'menos'];

// Los vídeos base viven en el Escritorio del Mac y, como respaldo, en el bucket
// `ig-posts/media/` (para que el motor también funcione desde GitHub Actions).
// Desde el 2026-10-08 entran también los dos reels de la app aprobados por el usuario en
// septiembre/octubre (editorial v4 y tipográfico v5): son los que mejor han funcionado.
const ANUNCIOS = [
  'blucop-reel-editorial.mp4', 'blucop-tipo.mp4',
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
// en campaña es la cuenta atrás DIARIA al 26-S; el resto del año es DIARIA y alterna por la
// paridad del día absoluto: par → reel_duelo, impar → reel_numero. Vive aquí y no en el cron
// de Actions ni en la tarea del Mac para que ambas máquinas lleguen siempre al mismo tipo
// (el cron solo dice «a esta hora»; qué toca lo calcula este fichero con la fecha).
if (tipo === 'tarde') {
  const diasAbs = Math.floor(Date.parse(fecha + 'T12:00:00Z') / 86400000);
  tipo = campania ? 'cuenta_atras' : (diasAbs % 2 === 0 ? 'reel_duelo' : 'reel_numero');
}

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
let rng = rngConSemilla(fecha + tipo);
const estado = await leerEstado();

// ── Historias de Lucas (desde 2026-11-18) ────────────────────────────────────
// Vídeos de historia con muñecos de palo, ya montados (lucas/videos/<slug>.mp4), sobre preguntas
// oficiales reales. Salen a mediodía en las fechas de lucas/calendario.json, en lugar de la pieza
// del calendario semanal y por delante del radar. Solo si no hay tipo forzado, no hay campaña, el
// vídeo existe y esa historia no se ha publicado ya. A mano: `node generar.mjs reel_historia`
// (la del día o, si no hay, la primera sin publicar; IG_LUCAS=<slug> fuerza una concreta).
const LUCAS = (() => { try { return JSON.parse(readFileSync(new URL('./lucas/calendario.json', import.meta.url), 'utf8')).historias ?? []; } catch { return []; } })();
const videoLucas = h => path.join(RAIZ, 'lucas', 'videos', `${h.slug}.mp4`);
const lucasLibre = h => existsSync(videoLucas(h)) && !(estado.usadas_lucas ?? []).includes(h.slug);
let historiaLucas = null;
if ((!process.argv[2] || process.argv[2] === 'auto') && !campania) {
  historiaLucas = LUCAS.find(h => h.fecha === fecha && lucasLibre(h)) ?? null;
  if (historiaLucas) { tipo = 'reel_historia'; rng = rngConSemilla(fecha + tipo); console.error(`lucas: hoy toca la historia «${historiaLucas.slug}»`); }
} else if (tipo === 'reel_historia') {
  historiaLucas = LUCAS.find(h => h.slug === process.env.IG_LUCAS && existsSync(videoLucas(h)))
    ?? LUCAS.find(h => h.fecha === fecha && lucasLibre(h)) ?? LUCAS.find(lucasLibre) ?? null;
}

// ── Radar (radar/decidir.mjs) ────────────────────────────────────────────────
// Cada día el radar decide por franja (RADAR_FRANJA: manana_tiktok / mediodia / concepto / tarde,
// la exporta motor.sh o serie-concepto.mjs) qué tipo, qué id del banco, qué gancho y qué hashtags
// toca. Solo manda si: el tipo viene del calendario (no forzado por argv, salvo RADAR_SOBRE_FORZADO=1
// que ponen la franja de mañana y el concepto), no hay campaña, no hay IG_SIN_RADAR=1 y la decisión
// es DE HOY y no es de demostración. Si algo falla, el calendario sigue intacto.
// OJO: la consola va por stderr; motor.sh lee la carpeta de la salida estándar.
{
  const forzado = !!process.argv[2] && !['auto', 'tarde'].includes(process.argv[2]);
  if (tipo !== 'reel_historia' && !TIPOS_V2.includes(tipo) && process.env.RADAR_FRANJA && !process.env.IG_SIN_RADAR && !campania && fecha === hoyMadrid()
      && (!forzado || process.env.RADAR_SOBRE_FORZADO)) {
    try {
      const dec = process.env.IG_RADAR_JSON ? JSON.parse(readFileSync(process.env.IG_RADAR_JSON, 'utf8')) : await kvLeer('radar_decision');   // IG_RADAR_JSON: solo para pruebas
      const f = dec && !dec.demo && dec.fecha === fecha ? dec.franjas?.[process.env.RADAR_FRANJA] : null;
      const permitidos = JSON.parse(readFileSync(new URL('./radar/config.json', import.meta.url), 'utf8')).franjas_permitidas?.[process.env.RADAR_FRANJA] ?? [];
      if (f?.tipo && permitidos.includes(f.tipo)) {
        const USADAS = { IG_DUDA_ID: 'usadas_dudas', IG_DENTRO_ID: 'usados_dentro', IG_QUE_ES_ID: 'usados_que_es', IG_CONCEPTO_ID: 'usados_conceptos_dia' };
        const calendario = tipo;
        tipo = f.tipo;
        rng = rngConSemilla(fecha + tipo);
        let eligio = false;
        for (const [k, id] of Object.entries(f.ids ?? {})) {
          if (USADAS[k] && id && !process.env[k] && !(estado[USADAS[k]] ?? []).includes(id)) { process.env[k] = id; eligio = true; }
        }
        // La tarde reconoce su carpeta por el tipo (lib/candado.mjs); un tipo ajeno a la tarde lleva el sufijo `-tarde`.
        if (process.env.RADAR_FRANJA === 'tarde' && !['reel_duelo', 'reel_numero', 'cuenta_atras'].includes(tipo) && !process.env.IG_SUFIJO && !process.env.IG_CARPETA) process.env.IG_SUFIJO = '-tarde';
        if (eligio) process.env.IG_RADAR_ELIGIO = '1';   // este id lo eligió el radar aquí: SÍ hay que marcarlo como usado
        if (f.gancho && !process.env.IG_GANCHO_RADAR) process.env.IG_GANCHO_RADAR = f.gancho;
        if (f.hashtags?.length && !process.env.IG_HASHTAGS_RADAR) process.env.IG_HASHTAGS_RADAR = f.hashtags.join(' ');
        console.error(`radar: franja ${process.env.RADAR_FRANJA} → tipo ${tipo}${tipo !== calendario ? ` (calendario: ${calendario})` : ''} (${f.motivo ?? 'sin motivo'})`);
      }
    } catch (e) { console.error(`radar: ignorado (${e.message}); sigo con el calendario.`); }
  }
}

// Uno de cada cuatro reels es un anuncio ya montado; los otros tres son pregunta en vídeo.
// La proporción importa: solo hay 4 anuncios (ANUNCIOS), así que al 50% se repetirían cada
// dos semanas. Las preguntas en vídeo salen de un pozo de decenas de miles y no se agotan.
// En campaña no hay anuncios enlatados: el gancho del 26-S ya hace de anuncio.
// 2026-10-23: FUERA. Los anuncios en el feed orgánico (11-40 de alcance, los peores de la
// cuenta) no los reparte Instagram; un anuncio solo funciona promocionado. `reel_anuncio` sigue
// forzable a mano. reel_idx se sigue contando porque alterna la música.
if (tipo === 'reel' && !campania) estado.reel_idx++;

// IG_SUFIJO (p. ej. `-tiktok`): carpeta aparte para las piezas solo de TikTok, para que no
// choquen con la de Instagram del mismo tipo y día.
// IG_CARPETA fuerza el nombre entero: la franja del concepto usa `concepto-<fecha>` (sin la fecha
// delante) para que el candado de mediodía no la confunda con el post del día.
const dir = asegurarDir(path.join(RAIZ, 'cola', process.env.IG_CARPETA || `${fecha}-${tipo}${process.env.IG_SUFIJO ?? ''}`));

// ── Contenido ──────────────────────────────────────────────────────────────
// Expresión de Postgres equivalente a RE_TRAMPA (palabras que hacen fallar una pregunta).
const SQL_TRAMPA = `p.enunciado ~ '\\m(NO|EXCEPTO|excepto|salvo|incorrecta|falsa|NUNCA|nunca|SIEMPRE|siempre)\\M'`;

async function traerPregunta({ dificil = false, maxEnunciado = 200, maxOpcion = 90, trampa = false, n = 1, excluir = [] } = {}) {
  const fuera = process.env.IG_REPETIR ? [] : [...estado.usadas_preguntas, ...excluir];   // IG_REPETIR=1: solo para montar muestras
  const usadas = fuera.length ? `and p.id not in (${fuera.map(id => `'${id}'`).join(',')})` : '';
  const filtro = dificil
    ? `and p.dificultad = 'dificil'`
    : `and p.es_examen_oficial and p.oposicion_codigo = 'escala_basica'`;
  const filas = await sql(`
    select p.id, p.enunciado, p.explicacion, p.es_examen_oficial, p.anio_examen, p.tema_numero,
           json_agg(json_build_object('texto', r.texto, 'correcta', r.es_correcta) order by r.letra) as opciones
    from preguntas p join respuestas r on r.pregunta_id = p.id
    where p.activo and coalesce(p.entra_en_oposicion, true)
      and coalesce(p.calidad_score_v2, 5) >= 4
      and length(p.enunciado) between 40 and ${maxEnunciado} ${filtro} ${usadas}
      ${trampa ? `and ${SQL_TRAMPA}` : ''}
    group by p.id
    having bool_and(length(r.texto) < ${maxOpcion}) and count(*) in (3, 4) and bool_or(r.es_correcta)
    order by random() limit ${n};`);
  if (filas.length < n) throw new Error(`Sin preguntas candidatas (${filas.length}/${n})`);
  filas.forEach(p => estado.usadas_preguntas.push(p.id));
  return n === 1 ? filas[0] : filas;
}

// «EL NÚMERO» (¿VERDADERO O FALSO?): pregunta del banco cuya respuesta correcta es una CIFRA o un PLAZO.
// El reel abre con una cifra (el «heroe») gigante: la correcta o un distractor, y se juzga V/F. No exige examen oficial (solo ~30 % de las veces se
// prefiere una oficial). Descarta la pregunta si el heroe se chiva en el enunciado, si el
// enunciado es de tipo NO/EXCEPTO (la respuesta correcta ya no sería la cifra «verdadera») o
// si las otras opciones no son cifras (el reto está en elegir entre números).
const NUMPAL = 'uno|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|quince|veinte|treinta|cuarenta|cincuenta|sesenta|setenta|noventa|cien|ciento|mil';
const RE_NUM_SQL = String.raw`\m(\d{1,3}(\.\d{3})*|${NUMPAL})\M`;   // ~* (insensible a mayúsculas): «Dos Senadores.»
const RE_NUM_JS = new RegExp(`(?<![\\p{L}\\d.])(\\d{1,3}(?:\\.\\d{3})+|\\d+|${NUMPAL})(?![\\p{L}\\d])`, 'iu');
const PALABRAS_NEXO = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'y', 'o', 'e', 'u', 'en', 'a', 'al', 'por', 'para', 'con', 'que', 'se', 'sin', 'su', 'sus']);
const sinTildes = x => String(x).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const mayus1 = x => x.charAt(0).toUpperCase() + x.slice(1);

function derivarHeroe(texto) {
  const t = String(texto).trim().replace(/[.;\s]+$/, '');
  // Referencias a normas («Artículo 26 CP», «Ley 4/2015») son identificadores, no una cifra con gancho.
  if (/^(art[ií]culo|art\.|ley|real decreto|rd|lo|orden|t[ií]tulo|cap[ií]tulo|tema|disposici[oó]n)\b/i.test(t)) return null;
  if (t.length <= 18) return mayus1(t);
  const m = RE_NUM_JS.exec(t);
  if (!m) return null;
  const sig = t.slice(m.index + m[0].length).match(/^\s+(\p{L}+)/u);
  const palabra = sig && !PALABRAS_NEXO.has(sinTildes(sig[1])) ? sig[1] : null;
  if (!palabra) return null;      // una cifra a secas sacada de una respuesta larga («3» de «Multa de 3 a 7 meses») no dice nada
  return mayus1(palabra ? `${m[0]} ${palabra}` : m[0]);
}

async function traerPreguntaNumero() {
  // IG_PREGUNTA_ID=<uuid> fuerza una pregunta concreta (para REHACER un reel ya publicado).
  const fija = /^[0-9a-f-]{36}$/i.test(process.env.IG_PREGUNTA_ID ?? '') ? process.env.IG_PREGUNTA_ID : null;
  const usadas = fija ? `and p.id = '${fija}'`
    : estado.usadas_preguntas.length ? `and p.id not in (${estado.usadas_preguntas.map(id => `'${id}'`).join(',')})` : '';
  const consulta = (soloOficial) => sql(`
    select p.id, p.enunciado, p.explicacion, p.es_examen_oficial, p.anio_examen, p.tema_numero,
           json_agg(json_build_object('texto', r.texto, 'correcta', r.es_correcta) order by r.letra) as opciones
    from preguntas p join respuestas r on r.pregunta_id = p.id
    where p.activo and coalesce(p.entra_en_oposicion, true)
      and coalesce(p.calidad_score_v2, 5) >= 4 and p.oposicion_codigo = 'escala_basica'
      and length(p.enunciado) between 40 and 150 ${soloOficial ? 'and p.es_examen_oficial' : ''} ${usadas}
    group by p.id
    having bool_and(length(r.texto) < 60) and count(*) in (3, 4) and bool_or(r.es_correcta)
      and bool_or(r.es_correcta and length(r.texto) <= 45 and r.texto ~* '${RE_NUM_SQL}')
      and bool_or(not r.es_correcta and r.texto ~* '${RE_NUM_SQL}')
    order by random() limit 30;`);
  // ¿Verdadero o falso? Si es verdadero se propone la respuesta correcta; si es falso, un
  // distractor con cifra de la MISMA pregunta (así el héroe nunca delata la opción correcta
  // entre opciones visibles: ya no hay opciones). IG_VF=v|f fuerza el resultado (para probar).
  const forzado = { v: true, f: false }[String(process.env.IG_VF ?? '').toLowerCase()];
  const esVerdadero = forzado ?? (rng() < 0.5);
  const enChivo = (heroe, enun) => {
    const h = sinTildes(heroe).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(?<![\\p{L}\\d])${h}(?![\\p{L}\\d])`, 'u').test(enun);
  };
  // ~30 % de las veces se intenta primero con una pregunta de examen oficial.
  for (const oficial of rng() < 0.3 ? [true, false] : [false]) {
    for (const p of await consulta(oficial)) {
      const ok = p.opciones.find(o => o.correcta);
      const correctaTxt = ok.texto.trim();
      if (RE_TRAMPA.test(p.enunciado)) continue;
      // Respuesta con cuantificador («más de una persona»): un distractor como «dos personas» sería también cierto.
      if (!esVerdadero && /\b(m[aá]s de|menos de|al menos|como m[ií]nimo|como m[aá]ximo|m[ií]nimo|m[aá]ximo|hasta|superior|inferior)\b/i.test(correctaTxt)) continue;
      const enun = sinTildes(p.enunciado).replace(/\s+/g, ' ');
      const distractores = p.opciones.filter(o => !o.correcta && RE_NUM_JS.test(o.texto)).map(o => o.texto.trim());
      if (!distractores.length) continue;
      const fuentes = esVerdadero ? [correctaTxt] : distractores.sort(() => rng() - 0.5);
      const correctaNorm = sinTildes(correctaTxt).replace(/\s+/g, ' ');
      const heroe = fuentes.map(derivarHeroe).find(h => h && !enChivo(h, enun)
        && (esVerdadero || !enChivo(h, correctaNorm)));      // un distractor no puede «contener» la respuesta correcta
      if (!heroe) continue;
      estado.usadas_preguntas.push(p.id);
      return { ...p, heroe, esVerdadero, correctaTxt, distractores };
    }
  }
  throw new Error('Sin preguntas candidatas para «El número»');
}

// Psicotécnico de TEXTO (sin imagen ni tabla) del banco de ómnibus: series, analogías,
// sinónimos, lógica… Las opciones vienen como lista de textos y la solución como letra.
const BLOQUES_PSICO = ['serie_numerica', 'serie_letras', 'analogia', 'sinonimo', 'antonimo', 'logica_ordenacion', 'aritmetica', 'silogismo', 'parentesco'];
async function traerPsicoTexto() {
  const usadas = (estado.usadas_psicos ?? []).length
    ? `and id not in (${estado.usadas_psicos.map(id => `'${id}'`).join(',')})` : '';
  const filas = await sql(`
    select id, bloque, enunciado, opciones, solucion, explicacion from psicotecnicos_preguntas
    where imagen_url is null and not coalesce(use_table, false)
      and bloque in (${BLOQUES_PSICO.map(b => `'${b}'`).join(',')})
      and length(enunciado) between 20 and 170 and length(coalesce(explicacion, '')) > 30
      and jsonb_typeof(opciones) = 'array' and jsonb_array_length(opciones) = 4 ${usadas}
    order by random() limit 1;`);
  const f = filas[0];
  if (!f) throw new Error('Sin psicotécnicos de texto candidatos');
  const ops = f.opciones.map(o => String(o));
  if (ops.some(o => o.length > 42)) { estado.usadas_psicos = [...(estado.usadas_psicos ?? []), f.id]; return traerPsicoTexto(); }
  const idx = 'abcd'.indexOf(String(f.solucion).toLowerCase());
  // Las series vienen como "¿Qué número continúa?\n\n11, 14, 19, ___": la serie se pinta en cajas.
  const [enun, ...resto] = f.enunciado.split(/\n+/).map(x => x.trim()).filter(Boolean);
  const serieTxt = resto.join(' ');
  const serie = /_{2,}|\?/.test(serieTxt) && serieTxt.includes(',') ? serieTxt.split(',').map(x => x.trim()).filter(Boolean) : null;
  estado.usadas_psicos = [...(estado.usadas_psicos ?? []), f.id];
  return {
    id: f.id, bloque: f.bloque, explicacion: f.explicacion,
    enunciado: serie ? enun : f.enunciado.replace(/\s*\n+\s*/g, ' '),
    serie,
    opciones: ops.map((t, i) => ({ texto: t, correcta: i === idx })),
  };
}

// "Tema X en 6 claves": seis flashcards del mismo tema que no se solapen entre sí.
async function traerRepasoTema(n = 6) {
  const usados = (estado.usados_temas_repaso ?? []);
  const filas = await sql(`
    select f.id, f.concepto_titulo, f.respuesta_texto, f.norma_referencia, f.tema_numero, e.titulo as tema_titulo
    from flashcards f left join esquemas e on e.numero = f.tema_numero
    where f.activo and coalesce(f.validada, true)
      and length(f.concepto_titulo) between 10 and 60 and length(f.respuesta_texto) between 40 and 200
      and f.tema_numero = (
        select tema_numero from flashcards
        where activo and coalesce(validada, true) and tema_numero is not null
          and length(concepto_titulo) between 10 and 60 and length(respuesta_texto) between 40 and 200
          ${usados.length ? `and tema_numero not in (${usados.join(',')})` : ''}
        group by tema_numero having count(*) >= ${n + 4}
        order by random() limit 1)
    order by random() limit 24;`);
  if (filas.length < n) throw new Error('Sin tema con suficientes claves');
  const palabras = s => new Set(String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').match(/[a-z]{5,}/g) ?? []);
  const solapan = (a, b) => { const [x, y] = [palabras(a), palabras(b)]; if (!x.size || !y.size) return false;
    return [...x].filter(p => y.has(p)).length / Math.min(x.size, y.size) > 0.5; };
  const elegidas = [];
  for (const f of filas) { if (elegidas.some(e => solapan(e.respuesta_texto, f.respuesta_texto) || solapan(e.concepto_titulo, f.concepto_titulo))) continue; elegidas.push(f); if (elegidas.length === n) break; }
  for (const f of filas) { if (elegidas.length === n) break; if (!elegidas.includes(f)) elegidas.push(f); }
  elegidas.forEach(f => estado.usadas_conceptos.push(f.id));
  const tema = elegidas[0].tema_numero;
  estado.usados_temas_repaso = [...usados, tema].slice(-30);
  return { tema, titulo: elegidas[0].tema_titulo ?? `Tema ${tema}`,
    claves: elegidas.map(f => ({ titulo: f.concepto_titulo.trim(), respuesta: f.respuesta_texto.trim(), norma: (f.norma_referencia ?? '').trim() })) };
}

// Datos REALES del banco de exámenes oficiales (nada inventado: se cuentan al generar).
async function traerDatos(modo) {
  const base = `from preguntas p where p.es_examen_oficial and p.oposicion_codigo = 'escala_basica' and p.activo and p.tema_numero is not null`;
  const anios = (await sql(`select distinct p.anio_examen as anio ${base} and p.anio_examen is not null order by 1;`)).map(r => r.anio);
  const total = (await sql(`select count(*)::int as total ${base};`))[0].total;
  const ranking = await sql(`
    select p.tema_numero as tema, count(*)::int as n, coalesce(max(e.titulo), '') as titulo
    ${base.replace('from preguntas p', 'from preguntas p left join esquemas e on e.numero = p.tema_numero')}
    group by p.tema_numero order by n desc, p.tema_numero;`);
  if (modo === 'mas') return { modo, anios, total, ranking: ranking.slice(0, 8) };
  if (modo === 'menos') return { modo, anios, total, ranking: ranking.slice(-8).reverse() };
  // Un tema en cifras: uno de los 20 con más preguntas que no se haya usado hace poco.
  const usados = estado.usados_temas_datos ?? [];
  const candidatos = ranking.slice(0, 20).filter(r => !usados.includes(r.tema));
  const elegido = elegir(candidatos.length ? candidatos : ranking.slice(0, 20), rng);
  estado.usados_temas_datos = [...usados, elegido.tema].slice(-12);
  const porAnio = anios.map(a => ({ anio: a, n: 0 }));
  for (const f of await sql(`select p.anio_examen as anio, count(*)::int as n ${base} and p.tema_numero = ${elegido.tema} group by 1;`)) {
    const b = porAnio.find(x => x.anio === f.anio); if (b) b.n = f.n;
  }
  const totalBanco = (await sql(`select count(*)::int as n from preguntas where activo and oposicion_codigo = 'escala_basica' and tema_numero = ${elegido.tema};`))[0].n;
  const claves = (await sql(`
    select concepto_titulo, respuesta_texto from flashcards
    where activo and coalesce(validada, true) and tema_numero = ${elegido.tema}
      and length(concepto_titulo) between 10 and 58 and length(respuesta_texto) between 40 and 190
    order by random() limit 3;`)).map(f => ({ titulo: f.concepto_titulo.trim(), respuesta: f.respuesta_texto.trim() }));
  return { modo, anios, total, tema: elegido.tema, titulo: elegido.titulo, totalTema: elegido.n,
    posicion: ranking.findIndex(r => r.tema === elegido.tema) + 1, nTemas: ranking.length, porAnio, totalBanco, claves };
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
  gancho = process.env.IG_GANCHO_RADAR || gancho;   // el radar manda sobre el gancho elegido al azar
  const clave = GANCHOS[tipo] ? tipo : (tipo.startsWith('reel') ? 'reel' : tipo);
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

// ── Ayudas de las plantillas v2 (sin voz: golpes de sonido y música más alta) ──
const cuentaAtrasV2 = (t0, paso) => [0, 1, 2].map(i => ({ fichero: audio('tap.mp3'), t: t0 + i * paso, volumen: 0.9 }));
const revelacionV2 = (t) => [{ fichero: audio('boom.mp3'), t, volumen: 0.8 }, { fichero: audio('correct_answer.mp3'), t: t + 0.05, volumen: 0.6 }];
const golpesOpciones = (tl, n) => Array.from({ length: n }, (_, i) => ({ fichero: audio('pop.mp3'), t: tl.tOps + i * tl.pasoOp, volumen: 0.5 }));
// En el pie de foto las normas van con su nombre, no con siglas.
const sinSiglas = (x) => x.replace(/\bLECrim\b/g, 'Ley de Enjuiciamiento Criminal').replace(/\bTFUE\b/g, 'Tratado de Funcionamiento de la Unión Europea')
  .replace(/\bTUE\b/g, 'Tratado de la Unión Europea').replace(/\bCE\b/g, 'de la Constitución').replace(/\bCP\b/g, 'del Código Penal').replace(/\bLO\b/g, 'Ley Orgánica');
async function renderV2(html, tl, pistas = [], { golpeInicial = true } = {}) {
  const frames = await capturarFotogramas(html, { duracion: tl.duracion, fps: 30, dir });
  const musica = (estado.reel_idx ?? 0) % 2 === 0
    ? { fichero: audio('musica-launch.mp3'), desde: 8.4, volumen: 0.22 }
    : { fichero: audio('musica-tap.mp3'), desde: 14.32, volumen: 0.22 };
  estado.reel_idx = (estado.reel_idx ?? 0) + 1;
  montarReel({ dirFrames: frames, fps: 30, duracion: tl.duracion, salida: path.join(dir, 'reel.mp4'), musica,
    pistas: [...(golpeInicial ? [{ fichero: audio('boom.mp3'), t: 0, volumen: 0.6 }] : []), ...pistas] });
}

// ── Tipos ──────────────────────────────────────────────────────────────────
const plazas = await plazasFundador();
const hashtagsAzar = hashtagsDelDia(rng);   // se calcula siempre para no mover la secuencia del rng
const bloqueFinal = [elegir(CTAS, rng), ctaFundadores(plazas), '', process.env.IG_HASHTAGS_RADAR || hashtagsAzar].filter(Boolean).join('\n');

// Todos los carruseles cierran con la misma slide: pide guardar y compartir. Es la que
// convierte una visita en un guardado, y el guardado es lo que mantiene vivo el post.
const CIERRE = 'z-cierre.jpg';
const conCierre = (slides) => [...slides, CIERRE];

if (tipo === 'pregunta' || tipo === 'pregunta_dificil') {
  const dificil = tipo === 'pregunta_dificil';
  const p = await traerPregunta({ dificil });
  await renderizar(
    [T.slidePregunta(p, { dificil }), T.slideRespuesta(p), T.slideCierre('pregunta', { plazas, dato: '+45.000 preguntas como esta' })],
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

} else if (esV2(tipo) && ['reel', 'reel_trampa', 'reel_psico'].includes(tipo)) {
  // v2 · PREGUNTA DE EXAMEN: mismas preguntas del banco, más cortas para que quepan en letra grande.
  const esPsico = tipo === 'reel_psico';
  const p = esPsico ? await traerPsicoTexto() : await traerPregunta(tipo === 'reel_trampa' ? { maxEnunciado: 175, maxOpcion: 80, trampa: true } : { maxEnunciado: 130, maxOpcion: 60 });
  if (tipo === 'reel_trampa' && !RE_TRAMPA.test(p.enunciado)) throw new Error('La pregunta trampa no contiene palabra trampa');
  const tl = lineaDeTiempoTest(p);
  const opciones = esPsico ? { chip: '🧩 PSICOTÉCNICO', fondo: '#7C5CFF', serie: p.serie ?? null }
    : tipo === 'reel_trampa' ? { chip: '⚠️ OJO: TIENE TRAMPA', fondo: '#0B0F1A', clave: RE_TRAMPA.exec(p.enunciado)?.[0] ?? null }
    : { chip: p.anio_examen ? `EXAMEN OFICIAL ${p.anio_examen}` : 'EXAMEN OFICIAL' };
  await renderV2(reelTest(p, tl, opciones), tl, [...golpesOpciones(tl, p.opciones.length), ...cuentaAtrasV2(tl.tRev - 3, 1), ...revelacionV2(tl.tRev)]);
  guardarMeta({ formato: 'reel', video: 'reel.mp4', duracion: tl.duracion, portada_ms: Math.round(tl.tPortada * 1000), v2: true,
    respuesta_correcta: 'ABCD'[p.opciones.findIndex(o => o.correcta)] ?? null, con_voz: false, anio_examen: p.anio_examen ?? null, bloque: p.bloque ?? null,
    caption: montarCaption(elegir(GANCHOS[tipo], rng), p.anio_examen && !esPsico ? `📅 Examen oficial ${p.anio_examen}${p.tema_numero ? ` · Tema ${p.tema_numero}` : ''}.` : '') + '\n\n' + bloqueFinal });

} else if (esV2(tipo) && tipo === 'reel_numero') {
  // v2 · ¿VERDADERO O FALSO?
  const p = await traerPreguntaNumero();
  const tl = lineaDeTiempoVF(p);
  const ref = p.anio_examen ? `Examen oficial ${p.anio_examen}${p.tema_numero ? ` · Tema ${p.tema_numero}` : ''}` : (p.tema_numero ? `Tema ${p.tema_numero} del temario` : '');
  await renderV2(reelVF(p, tl, { heroe: p.heroe, esVerdadero: p.esVerdadero, correctaTxt: p.correctaTxt, ref }), tl,
    [...cuentaAtrasV2(tl.tCuenta, tl.paso), ...revelacionV2(tl.tRev), { fichero: audio('pop.mp3'), t: tl.tRazon, volumen: 0.6 }]);
  const gancho = elegir(GANCHOS.reel_numero, rng).replaceAll('{heroe}', p.heroe);
  guardarMeta({ formato: 'reel', video: 'reel.mp4', duracion: tl.duracion, portada_ms: Math.round(tl.tPortada * 1000), v2: true,
    es_verdadero: p.esVerdadero, heroe: p.heroe, respuesta_correcta: p.correctaTxt, con_voz: false, tema: p.tema_numero ?? null, anio_examen: p.anio_examen ?? null,
    caption: montarCaption(gancho, p.anio_examen ? `📅 Examen oficial ${p.anio_examen}${p.tema_numero ? ` · Tema ${p.tema_numero}` : ''}.` : (p.tema_numero ? `📚 Tema ${p.tema_numero}.` : '')) + '\n\n' + bloqueFinal });

} else if (esV2(tipo) && tipo === 'reel_duelo') {
  // v2 · NO LO CONFUNDAS
  let libres = DUELOS.filter(x => !(estado.usados_duelos ?? []).includes(x.id));
  if (!libres.length) { estado.usados_duelos = []; libres = [...DUELOS]; }
  const d = DUELOS.find(x => x.id === process.env.IG_DUELO_ID) ?? elegir(libres, rng);
  estado.usados_duelos = [...(estado.usados_duelos ?? []), d.id];
  const swap = rng() < 0.5;
  const tl = lineaDeTiempoDuelo2();
  await renderV2(reelDuelo2(d, tl, { swap }), tl, [{ fichero: audio('boom.mp3'), t: 0.25, volumen: 0.6 }, { fichero: audio('whoosh.mp3'), t: tl.tCarta - 0.1, volumen: 0.5 },
    ...cuentaAtrasV2(tl.tCuenta, tl.paso), ...revelacionV2(tl.tRev), { fichero: audio('whoosh.mp3'), t: tl.tChuleta - 0.05, volumen: 0.5 },
    { fichero: audio('pop.mp3'), t: tl.tChuleta + 0.3, volumen: 0.7 }, { fichero: audio('pop.mp3'), t: tl.tChuleta + 0.48, volumen: 0.7 }]);
  guardarMeta({ formato: 'reel', video: 'reel.mp4', duracion: tl.duracion, portada_ms: Math.round(tl.tPortada * 1000), v2: true,
    respuesta_correcta: (d.quiz.respuesta === 'a') === !swap ? 'A' : 'B', con_voz: false, duelo: d.id, tema: d.tema, izquierda: swap ? 'b' : 'a',
    caption: montarCaption(elegir(GANCHOS.reel_duelo, rng), `🧠 Tema ${d.tema} · ${sinSiglas(d.norma)}`) + '\n\n' + bloqueFinal });

} else if (esV2(tipo) && tipo === 'reel_dato') {
  // v2 · EL DATO (misma rotación y mismas cuentas que el antiguo)
  const modos = DATOS_OPOSICION.length ? [...MODOS_DATOS, 'publico'] : MODOS_DATOS;
  const modo = (modos.includes(process.env.IG_DATO_MODO) && process.env.IG_DATO_MODO) || modos[(estado.datos_idx ?? 0) % modos.length];
  estado.datos_idx = (estado.datos_idx ?? 0) + 1;
  let base, publico = null;
  if (modo === 'publico') {
    const i = (estado.datos_publico_idx ?? 0) % DATOS_OPOSICION.length;
    publico = DATOS_OPOSICION[i]; estado.datos_publico_idx = i + 1; base = { modo, anios: [] };
  } else base = await traerDatos(modo);
  const dato = prepararDato(base, publico);
  const tl = lineaDeTiempoDato2({ nApoyo: Math.min(3, dato.apoyo.length) });
  await renderV2(reelDato2(dato, tl), tl, [...Array.from({ length: 4 }, (_, k) => ({ fichero: audio('tap.mp3'), t: 0.1 + k * 0.2, volumen: 0.4 })),
    { fichero: audio('boom.mp3'), t: tl.roll, volumen: 0.7 }, ...tl.tApoyo.map(t => ({ fichero: audio('pop.mp3'), t, volumen: 0.8 })),
    { fichero: audio('whoosh.mp3'), t: tl.tPista - 0.1, volumen: 0.5 }], { golpeInicial: false });
  let extra;
  if (publico) extra = `📊 ${publico.titular} (Fuente: ${publico.fuente}).`;
  else if (modo === 'tema') extra = `📊 Tema ${base.tema} · ${base.titulo}: ${base.totalTema} preguntas en ${base.porAnio.length} exámenes oficiales (${base.posicion}º de ${base.nTemas}).`;
  else extra = `📊 ${base.total} preguntas oficiales (${Math.min(...base.anios)}-${Math.max(...base.anios)}) contadas tema a tema. ${modo === 'mas' ? 'Los que más caen' : 'Los que menos caen'}: ${base.ranking.slice(0, 3).map(r => `Tema ${r.tema} (${r.n})`).join(' · ')}.`;
  guardarMeta({ formato: 'reel', video: 'reel.mp4', duracion: tl.duracion, portada_ms: Math.round(tl.tPortada * 1000), v2: true, con_voz: false, modo,
    cifra: dato.cifra, tema: base.tema ?? null, ranking: base.ranking ?? null,
    caption: montarCaption(elegir(GANCHOS.reel_dato, rng), extra) + '\n\n' + bloqueFinal });

} else if (esV2(tipo) && tipo === 'reel_concepto') {
  // v2 · EL CONCEPTO DEL DÍA
  let libres = CONCEPTOS.filter(x => !(estado.usados_conceptos_dia ?? []).includes(x.id));
  if (!libres.length) { estado.usados_conceptos_dia = []; libres = [...CONCEPTOS]; }
  const c = CONCEPTOS.find(x => x.id === process.env.IG_CONCEPTO_ID) ?? libres[0];
  if (!process.env.IG_CONCEPTO_ID || process.env.IG_RADAR_ELIGIO) estado.usados_conceptos_dia = [...(estado.usados_conceptos_dia ?? []), c.id];
  const tl = lineaDeTiempoConcepto2(c);
  await renderV2(reelConcepto2(c, tl), tl, [{ fichero: audio('pop.mp3'), t: tl.tCita, volumen: 0.7 }, { fichero: audio('whoosh.mp3'), t: tl.tSub, volumen: 0.5 },
    { fichero: audio('pop.mp3'), t: tl.tPie, volumen: 0.7 }]);
  const caption = [`🧠 El concepto del día: ${c.titular}`, `«${c.cita}»\n— ${c.ley_larga}`, c.contexto, `💬 ${c.pregunta}`,
    `📚 Lo tienes en BluCop, en el bloque de ${c.bloque}.`, bloqueFinal].join('\n\n');
  guardarMeta({ formato: 'reel', video: 'reel.mp4', duracion: tl.duracion, portada_ms: Math.round(tl.tPortada * 1000), v2: true, con_voz: false,
    concepto: c.id, ley: c.ley_id, articulo: c.articulo_num, caption });

} else if (esV2(tipo) && tipo === 'reel_que_es') {
  // v2 · ¿SABRÍAS DECIR QUÉ…? (la pregunta de examen con la ilustración del Laboratorio encima)
  let libres = QUE_ES.filter(x => !(estado.usados_que_es ?? []).includes(x.id));
  if (!libres.length) { estado.usados_que_es = []; libres = [...QUE_ES]; }
  const q = QUE_ES.find(x => x.id === process.env.IG_QUE_ES_ID) ?? libres[0];
  if (!process.env.IG_QUE_ES_ID || process.env.IG_RADAR_ELIGIO) estado.usados_que_es = [...(estado.usados_que_es ?? []), q.id];
  const res = await fetch(q.imagen);
  if (!res.ok) throw new Error(`imagen ${q.imagen}: ${res.status}`);
  const img = 'data:image/webp;base64,' + Buffer.from(await res.arrayBuffer()).toString('base64');
  const p = { enunciado: q.pregunta, opciones: q.opciones.map((t, i) => ({ texto: t, correcta: i === q.correcta })) };
  const tl = lineaDeTiempoTest({ ...p, enunciado: q.pregunta + q.pista }, { extra: q.revelacion });
  await renderV2(reelTest(p, tl, { chip: q.kicker, fondo: '#0EA5A3', imagen: img, pista: q.pista, extra: q.revelacion }), tl,
    [...golpesOpciones(tl, 3), ...cuentaAtrasV2(tl.tRev - 3, 1), ...revelacionV2(tl.tRev)]);
  const caption = [q.titular, ...(q.titular.includes(q.pista.replace(/[«»]/g, '')) ? [] : [`🔎 ${q.pista}`]),
    '💬 Comenta tu letra (A, B o C) y mándaselo a quien esté opositando contigo.',
    `📚 Esta y más, ilustradas, en el Laboratorio de BluCop (${q.kicker.split(' · ')[0].toLowerCase().replace('tema', 'Tema')}).`, bloqueFinal].join('\n\n');
  guardarMeta({ formato: 'reel', video: 'reel.mp4', duracion: tl.duracion, portada_ms: Math.round(tl.tPortada * 1000), v2: true,
    con_voz: false, que_es: q.id, serie: q.serie, respuesta_correcta: 'ABC'[q.correcta], caption });

} else if (esV2(tipo) && tipo === 'reel_duda') {
  // v2 · LA DUDA DEL OPOSITOR: la plantilla de «¿Sí o no?» con el banco de dudas (dudas.json).
  let libres = DUDAS.filter(x => !(estado.usadas_dudas ?? []).includes(x.id));
  if (!libres.length) { estado.usadas_dudas = []; libres = [...DUDAS]; }
  const d = DUDAS.find(x => x.id === process.env.IG_DUDA_ID) ?? libres[0];
  if (!process.env.IG_DUDA_ID || process.env.IG_RADAR_ELIGIO) estado.usadas_dudas = [...(estado.usadas_dudas ?? []), d.id];
  const tl = lineaDeTiempoSiNo();
  await renderV2(reelSiNo(d, tl, { chip: '🤔 LA DUDA DEL OPOSITOR' }), tl,
    [...cuentaAtrasV2(tl.tCuenta, tl.paso), ...revelacionV2(tl.tRev), { fichero: audio('pop.mp3'), t: tl.tRazon, volumen: 0.6 }]);
  const caption = [d.pregunta, `Respuesta corta: ${d.veredicto.toLowerCase().replace(/…$/, '…')}`, d.explicacion, `📖 ${d.ley_larga}.`,
    '💬 ¿Tienes otra duda sobre la policía o la oposición? Déjala en comentarios y la respondemos en otro vídeo.', bloqueFinal].join('\n\n');
  guardarMeta({ formato: 'reel', video: 'reel.mp4', duracion: tl.duracion, portada_ms: Math.round(tl.tPortada * 1000), v2: true,
    con_voz: false, duda: d.id, ley: d.ley_id, articulo: d.articulo_num, caption });

} else if (esV2(tipo) && tipo === 'reel_dentro') {
  // v2 · LA POLICÍA POR DENTRO
  let libres = DENTRO.filter(x => !(estado.usados_dentro ?? []).includes(x.id));
  if (!libres.length) { estado.usados_dentro = []; libres = [...DENTRO]; }
  const u = DENTRO.find(x => x.id === process.env.IG_DENTRO_ID) ?? libres[0];
  if (!process.env.IG_DENTRO_ID || process.env.IG_RADAR_ELIGIO) estado.usados_dentro = [...(estado.usados_dentro ?? []), u.id];
  const img = 'data:image/webp;base64,' + readFileSync(path.join(RAIZ, 'marca', 'policia-dentro', `${u.id}.webp`)).toString('base64');
  const tl = lineaDeTiempoDentro2();
  await renderV2(reelDentro2({ ...u, img }, tl), tl, [{ fichero: audio('boom.mp3'), t: tl.tUnidad, volumen: 0.8 },
    ...tl.tDatos.map(t => ({ fichero: audio('pop.mp3'), t, volumen: 0.8 })), { fichero: audio('whoosh.mp3'), t: tl.tPie, volumen: 0.4 }]);
  const caption = [`${u.gancho} 👮`, u.explicacion, u.datos.map((x, k) => `${k + 1}️⃣ ${x}`).join('\n'), `📖 ${u.ley_larga}.`,
    '💬 ¿Qué unidad quieres que te enseñemos la próxima vez? Dínoslo en comentarios.', bloqueFinal].join('\n\n');
  guardarMeta({ formato: 'reel', video: 'reel.mp4', duracion: tl.duracion, portada_ms: Math.round(tl.tPortada * 1000), v2: true, con_voz: false, dentro: u.id, caption });

} else if (tipo === 'reel' || tipo === 'reel_trampa' || tipo === 'reel_psico') {
  // Reel ANIMADO (desde 2026-10-08): la pregunta entra con barrido, las opciones una a una,
  // la voz la lee, el cronómetro cuenta atrás con tics, la respuesta se marca en verde y
  // se explica el porqué; cierre con "comenta tu letra / mándaselo". Sonido original
  // (voz + música + efectos): un reel mudo no retiene a nadie en el scroll.
  const esPsico = tipo === 'reel_psico';
  const p = esPsico ? await traerPsicoTexto()
    : await traerPregunta({ maxEnunciado: 175, maxOpcion: 80, trampa: tipo === 'reel_trampa' });
  if (tipo === 'reel_trampa' && !RE_TRAMPA.test(p.enunciado)) throw new Error('La pregunta trampa no contiene palabra trampa');
  const cronometro = esPsico ? 12 : 6;

  // Voz: pregunta y explicación en una sola toma. Sin voz, el reel sale igual y más corto.
  const [voz, vozExpl] = sintetizarSecuencia([textoVozPregunta(p, { conOpciones: esPsico ? false : null }), textoVozExplicacion(p)],
    [path.join(dir, 'voz.mp3'), path.join(dir, 'voz-expl.mp3')]);
  const vozDur = voz ? duracionAudio(voz) : 0;
  const explDur = vozExpl ? duracionAudio(vozExpl) : 0;
  const tl = lineaDeTiempo({ vozDur, explDur, cronometro, nOpciones: p.opciones.length });

  const html = reelPregunta(p, tl, { modo: esPsico ? 'psico' : (tipo === 'reel_trampa' ? 'trampa' : 'oficial'),
    serie: p.serie ?? null, tema: campania ? null : p.tema_numero ?? null });
  const frames = await capturarFotogramas(html, { duracion: tl.duracion, fps: 24, dir });

  const pistas = [
    { fichero: audio('whoosh.mp3'), t: Math.max(0, tl.tPregunta - 0.1), volumen: 0.5 },
    ...tl.tOpciones.map(t => ({ fichero: audio('pop.mp3'), t, volumen: 0.9 })),
    ...Array.from({ length: cronometro }, (_, k) => ({ fichero: audio('tap.mp3'), t: tl.tCrono + k, volumen: k >= cronometro - 3 ? 1 : 0.45 })),
    { fichero: audio('correct_answer.mp3'), t: tl.tRespuesta, volumen: 0.8 },
    { fichero: audio('boom.mp3'), t: tl.tFin + 0.2, volumen: 0.45 },
  ];
  if (voz) pistas.push({ fichero: voz, t: tl.tVoz, volumen: 1 });
  if (vozExpl) pistas.push({ fichero: vozExpl, t: tl.tVozExpl, volumen: 1 });
  // Dos pistas de música propias (Eleven Music, septiembre) alternando; el golpe de
  // "Tap into Tomorrow" está a los 16,36 s del fichero → entra a los ~2 s del reel.
  const musica = estado.reel_idx % 2 === 0
    ? { fichero: audio('musica-tap.mp3'), desde: 14.32, volumen: 0.15 }
    : { fichero: audio('musica-launch.mp3'), desde: 8.4, volumen: 0.15 };
  montarReel({ dirFrames: frames, fps: 24, duracion: tl.duracion, salida: path.join(dir, 'reel.mp4'), musica, pistas,
    vozRango: voz ? [tl.tVoz, tl.tVoz + vozDur] : null });

  const letras = ['A', 'B', 'C', 'D'];
  const correcta = p.opciones.findIndex(o => o.correcta);
  guardarMeta({ formato: 'reel', video: 'reel.mp4', duracion: Math.round(tl.duracion * 10) / 10,
    // Portada del reel en la cuadrícula: el fotograma con la pregunta y las opciones ya en pantalla.
    portada_ms: Math.round((tl.tCrono - 0.6) * 1000),
    respuesta_correcta: letras[correcta] ?? null, con_voz: !!voz, anio_examen: p.anio_examen ?? null, bloque: p.bloque ?? null,
    caption: montarCaption(elegir(GANCHOS[tipo], rng), p.anio_examen && !esPsico ? `📅 Examen oficial ${p.anio_examen}${p.tema_numero ? ` · Tema ${p.tema_numero}` : ''}.` : '') + '\n\n' + bloqueFinal });

} else if (tipo === 'reel_numero') {
  // «¿VERDADERO O FALSO?» (tarde, días impares; el tipo se llama reel_numero): abre con una cifra
  // GIGANTE (el héroe), que luego es la «respuesta propuesta» de la pregunta: o la correcta o un
  // distractor de la misma pregunta. El espectador decide V o F con cronómetro de 5 s.
  // IG_VF=v|f fuerza verdadero/falso (solo para probar a mano).
  const p = await traerPreguntaNumero();
  const cronometro = 5;

  const [vozHeroe, voz, vozExpl] = sintetizarSecuencia(
    [`${p.heroe}. ¿Sabes de qué va?`, textoVozPreguntaVF(p, p.heroe), textoVozRevelacionVF(p, p)],
    ['voz-heroe.mp3', 'voz.mp3', 'voz-expl.mp3'].map(f => path.join(dir, f)));
  const vozDur0 = vozHeroe ? duracionAudio(vozHeroe) : 0;
  const vozDur = voz ? duracionAudio(voz) : 0;
  const explDur = vozExpl ? duracionAudio(vozExpl) : 0;
  const tl = lineaDeTiempoNumero({ vozDur0, vozDur, explDur, cronometro, nOpciones: 2 });

  const html = reelNumero(p, tl, { heroe: p.heroe, esVerdadero: p.esVerdadero, correctaTxt: p.correctaTxt, tema: p.tema_numero ?? null });
  const frames = await capturarFotogramas(html, { duracion: tl.duracion, fps: 24, dir });

  const pistas = [
    { fichero: audio('boom.mp3'), t: tl.tHero, volumen: 0.7 },
    { fichero: audio('whoosh.mp3'), t: Math.max(0, tl.tTrans - 0.1), volumen: 0.45 },
    { fichero: audio('whoosh.mp3'), t: Math.max(0, tl.tPregunta - 0.1), volumen: 0.5 },
    ...tl.tOpciones.map(t => ({ fichero: audio('pop.mp3'), t, volumen: 0.9 })),
    ...Array.from({ length: cronometro }, (_, k) => ({ fichero: audio('tap.mp3'), t: tl.tCrono + k, volumen: k >= cronometro - 3 ? 1 : 0.45 })),
    { fichero: audio('correct_answer.mp3'), t: tl.tRespuesta, volumen: 0.8 },
    { fichero: audio('boom.mp3'), t: tl.tFin + 0.2, volumen: 0.45 },
  ];
  if (vozHeroe) pistas.push({ fichero: vozHeroe, t: tl.tVoz0, volumen: 1 });
  if (voz) pistas.push({ fichero: voz, t: tl.tVoz, volumen: 1 });
  if (vozExpl) pistas.push({ fichero: vozExpl, t: tl.tVozExpl, volumen: 1 });
  const musica = estado.reel_idx % 2 === 0
    ? { fichero: audio('musica-tap.mp3'), desde: 14.32, volumen: 0.15 }
    : { fichero: audio('musica-launch.mp3'), desde: 8.4, volumen: 0.15 };
  montarReel({ dirFrames: frames, fps: 24, duracion: tl.duracion, salida: path.join(dir, 'reel.mp4'), musica, pistas,
    vozRango: (vozHeroe || voz) ? [vozHeroe ? tl.tVoz0 : tl.tVoz, voz ? tl.tVoz + vozDur : tl.tVoz0 + vozDur0] : null });

  // El caption NO desvela si es verdadero (ni la respuesta correcta).
  const gancho = elegir(GANCHOS.reel_numero, rng).replaceAll('{heroe}', p.heroe);
  guardarMeta({ formato: 'reel', video: 'reel.mp4', duracion: Math.round(tl.duracion * 10) / 10,
    // Portada: el número gigante, ya a tamaño completo (es lo que se ve en la cuadrícula del perfil).
    portada_ms: Math.round(tl.tPortada * 1000),
    es_verdadero: p.esVerdadero, heroe: p.heroe, respuesta_correcta: p.correctaTxt,
    con_voz: !!(vozHeroe && voz), tema: p.tema_numero ?? null, anio_examen: p.anio_examen ?? null,
    caption: montarCaption(gancho, p.anio_examen ? `📅 Examen oficial ${p.anio_examen}${p.tema_numero ? ` · Tema ${p.tema_numero}` : ''}.` : (p.tema_numero ? `📚 Tema ${p.tema_numero}.` : '')) + '\n\n' + bloqueFinal });

} else if (tipo === 'reel_duelo') {
  // «NO LO CONFUNDAS» (domingo): dos conceptos que se mezclan. Las tarjetas entran desde los
  // lados, el VS golpea, las claves se revelan alternando lado (cada una con su pop y su voz)
  // y cierra un quiz A/B con cronómetro. Cada clave sale de texto real del temario (duelos.mjs).
  let libres = DUELOS.filter(x => !(estado.usados_duelos ?? []).includes(x.id));
  if (!libres.length) { estado.usados_duelos = []; libres = [...DUELOS]; }   // agotados: se reinicia
  const d = elegir(libres, rng);
  estado.usados_duelos = [...(estado.usados_duelos ?? []), d.id];
  const swap = rng() < 0.5;   // qué concepto va a la izquierda (A): así la respuesta no se hace previsible
  const cronometro = 5;

  const tx = textosVozDuelo(d, { swap });
  const OPC_VOZ = { rate: '+20%' };
  // Toda la locución en una toma. Sin voz, el reel sale con 1,6 s por clave (lineaDeTiempoDuelo).
  const vocesDuelo = sintetizarSecuencia([tx.intro, ...tx.claves, tx.quiz, tx.respuesta],
    ['voz-intro.mp3', ...tx.claves.map((t, k) => `voz-clave-${k}.mp3`), 'voz-quiz.mp3', 'voz-resp.mp3'].map(f => path.join(dir, f)), OPC_VOZ);
  const vozIntro = vocesDuelo[0];
  const vozClaves = vozIntro ? vocesDuelo.slice(1, 1 + tx.claves.length) : tx.claves.map(() => null);
  const vozQuiz = vozIntro ? vocesDuelo.at(-2) : null;
  const vozResp = vozIntro ? vocesDuelo.at(-1) : null;
  const dur = f => (f ? duracionAudio(f) : 0);
  const tl = lineaDeTiempoDuelo({ d1: dur(vozIntro), dClaves: vozClaves.map(dur), d2: dur(vozQuiz), d3: dur(vozResp), cronometro });

  const html = reelDuelo(d, tl, { swap });
  const frames = await capturarFotogramas(html, { duracion: tl.duracion, fps: 24, dir });

  const pistas = [
    { fichero: audio('whoosh.mp3'), t: Math.max(0, tl.tCards - 0.1), volumen: 0.5 },
    { fichero: audio('boom.mp3'), t: tl.tVS, volumen: 0.6 },
    ...tl.tClaves.map(t => ({ fichero: audio('pop.mp3'), t, volumen: 0.9 })),
    { fichero: audio('whoosh.mp3'), t: tl.tQuiz, volumen: 0.4 },
    ...Array.from({ length: cronometro }, (_, k) => ({ fichero: audio('tap.mp3'), t: tl.tCrono + k, volumen: k >= cronometro - 3 ? 1 : 0.45 })),
    { fichero: audio('correct_answer.mp3'), t: tl.tRespuesta, volumen: 0.8 },
    { fichero: audio('boom.mp3'), t: tl.tFin + 0.2, volumen: 0.45 },
  ];
  if (vozIntro) pistas.push({ fichero: vozIntro, t: tl.tVoz1, volumen: 1 });
  vozClaves.forEach((v, k) => { if (v) pistas.push({ fichero: v, t: tl.tClaves[k] + 0.05, volumen: 1 }); });
  if (vozQuiz) pistas.push({ fichero: vozQuiz, t: tl.tVoz2, volumen: 1 });
  if (vozResp) pistas.push({ fichero: vozResp, t: tl.tVoz3, volumen: 1 });
  const musica = estado.reel_idx % 2 === 0
    ? { fichero: audio('musica-tap.mp3'), desde: 14.32, volumen: 0.15 }
    : { fichero: audio('musica-launch.mp3'), desde: 8.4, volumen: 0.15 };
  montarReel({ dirFrames: frames, fps: 24, duracion: tl.duracion, salida: path.join(dir, 'reel.mp4'), musica, pistas,
    vozRango: vozIntro ? [tl.tVoz1, tl.tVoz3 + dur(vozResp)] : null });

  guardarMeta({ formato: 'reel', video: 'reel.mp4', duracion: Math.round(tl.duracion * 10) / 10,
    // Portada: las dos columnas con todas las claves ya reveladas (justo antes de que suban para el quiz).
    portada_ms: Math.round(tl.tPortada * 1000),
    respuesta_correcta: tx.letraOk, con_voz: !!vozIntro, duelo: d.id, tema: d.tema, izquierda: swap ? 'b' : 'a',
    caption: montarCaption(elegir(GANCHOS.reel_duelo, rng), `🧠 Tema ${d.tema} · ${d.norma}`) + '\n\n' + bloqueFinal });

} else if (tipo === 'reel_dentro') {
  // «LA POLICÍA POR DENTRO»: una unidad o centro por reel (ver plantillas-reel.mjs).
  let libres = DENTRO.filter(x => !(estado.usados_dentro ?? []).includes(x.id));
  if (!libres.length) { estado.usados_dentro = []; libres = [...DENTRO]; }   // agotado: se reinicia
  const p = DENTRO.find(x => x.id === process.env.IG_DENTRO_ID) ?? libres[0];
  if (!process.env.IG_DENTRO_ID || process.env.IG_RADAR_ELIGIO) estado.usados_dentro = [...(estado.usados_dentro ?? []), p.id];
  const img = 'data:image/webp;base64,' + readFileSync(path.join(RAIZ, 'marca', 'policia-dentro', `${p.id}.webp`)).toString('base64');
  const OPC_VOZ = { rate: '+12%' };
  const [voz1, voz2] = sintetizarSecuencia([p.gancho, p.explicacion],
    [path.join(dir, 'voz-gancho.mp3'), path.join(dir, 'voz-explicacion.mp3')], OPC_VOZ);
  const dur = f => (f ? duracionAudio(f) : 0);
  const tl = lineaDeTiempoDentro({ d1: dur(voz1), d2: dur(voz2), p });
  const frames = await capturarFotogramas(reelDentro({ ...p, img }, tl), { duracion: tl.duracion, fps: 24, dir });
  const pistas = [
    { fichero: audio('whoosh.mp3'), t: tl.tTitulo, volumen: 0.5 },
    ...tl.tDatos.map(t => ({ fichero: audio('pop.mp3'), t, volumen: 0.7 })),
    { fichero: audio('whoosh.mp3'), t: tl.tCita, volumen: 0.4 },
  ];
  if (voz1) pistas.push({ fichero: voz1, t: tl.tVoz1, volumen: 1 });
  if (voz2) pistas.push({ fichero: voz2, t: tl.tVoz2, volumen: 1 });
  const musica = estado.reel_idx % 2 === 0
    ? { fichero: audio('musica-launch.mp3'), desde: 8.4, volumen: 0.14 }
    : { fichero: audio('musica-tap.mp3'), desde: 14.32, volumen: 0.14 };
  montarReel({ dirFrames: frames, fps: 24, duracion: tl.duracion, salida: path.join(dir, 'reel.mp4'), musica, pistas,
    vozRango: voz1 ? [tl.tVoz1, tl.tCita] : null });
  const caption = [
    `${p.gancho} 👮`,
    p.explicacion,
    p.datos.map((d, k) => `${k + 1}️⃣ ${d}`).join('\n'),
    `📖 ${p.ley_larga}.`,
    '💬 ¿Qué unidad quieres que te enseñemos la próxima vez? Dínoslo en comentarios.',
    bloqueFinal,
  ].join('\n\n');
  guardarMeta({ formato: 'reel', video: 'reel.mp4', duracion: tl.duracion, portada_ms: Math.round(tl.tPortada * 1000),
    con_voz: !!voz1, dentro: p.id, caption });

} else if (tipo === 'reel_duda') {
  // «LA DUDA DEL OPOSITOR»: el formato que más se ve en TikTok en el nicho (ver plantillas-reel.mjs).
  let libres = DUDAS.filter(x => !(estado.usadas_dudas ?? []).includes(x.id));
  if (!libres.length) { estado.usadas_dudas = []; libres = [...DUDAS]; }   // agotado: se reinicia
  const d = DUDAS.find(x => x.id === process.env.IG_DUDA_ID) ?? libres[0];
  if (!process.env.IG_DUDA_ID || process.env.IG_RADAR_ELIGIO) estado.usadas_dudas = [...(estado.usadas_dudas ?? []), d.id];
  const OPC_VOZ = { rate: '+12%' };
  const [voz1, voz2] = sintetizarSecuencia([d.pregunta, d.explicacion],
    [path.join(dir, 'voz-pregunta.mp3'), path.join(dir, 'voz-explicacion.mp3')], OPC_VOZ);
  const dur = f => (f ? duracionAudio(f) : 0);
  const tl = lineaDeTiempoDuda({ d1: dur(voz1), d2: dur(voz2), d });
  const frames = await capturarFotogramas(reelDuda(d, tl), { duracion: tl.duracion, fps: 24, dir });
  const pistas = [
    { fichero: audio('pop.mp3'), t: tl.tBocadillo, volumen: 0.8 },
    { fichero: audio('boom.mp3'), t: tl.tSello, volumen: 0.7 },
    { fichero: audio('whoosh.mp3'), t: tl.tCita, volumen: 0.4 },
  ];
  if (voz1) pistas.push({ fichero: voz1, t: tl.tVoz1, volumen: 1 });
  if (voz2) pistas.push({ fichero: voz2, t: tl.tVoz2, volumen: 1 });
  const musica = estado.reel_idx % 2 === 0
    ? { fichero: audio('musica-tap.mp3'), desde: 14.32, volumen: 0.14 }
    : { fichero: audio('musica-launch.mp3'), desde: 8.4, volumen: 0.14 };
  montarReel({ dirFrames: frames, fps: 24, duracion: tl.duracion, salida: path.join(dir, 'reel.mp4'), musica, pistas,
    vozRango: voz1 ? [tl.tVoz1, tl.tCita] : null });
  const caption = [
    d.pregunta,
    `Respuesta corta: ${d.veredicto.toLowerCase().replace(/…$/, '…')}`,
    d.explicacion,
    `📖 ${d.ley_larga}.`,
    '💬 ¿Tienes otra duda sobre la policía o la oposición? Déjala en comentarios y la respondemos en otro vídeo.',
    bloqueFinal,
  ].join('\n\n');
  guardarMeta({ formato: 'reel', video: 'reel.mp4', duracion: tl.duracion, portada_ms: Math.round(tl.tPortada * 1000),
    con_voz: !!voz1, duda: d.id, ley: d.ley_id, articulo: d.articulo_num, caption });

} else if (tipo === 'reel_sino' || tipo === 'reel_ruleta') {
  // Formatos v2 (plantillas-v2.mjs). Banco: impacto.json, donde solo vale lo que lleva `revisado`
  // (revisión independiente contra el Boletín Oficial). Sin voz: golpes de sonido y música.
  const esSiNo = tipo === 'reel_sino';
  const banco = JSON.parse(readFileSync(new URL('./impacto.json', import.meta.url), 'utf8'))[esSiNo ? 'sino' : 'ruleta'].filter(x => x.revisado);
  const clave = esSiNo ? 'usadas_sino' : 'usadas_ruleta';
  let libres = banco.filter(x => !(estado[clave] ?? []).includes(x.id));
  if (!libres.length) { estado[clave] = []; libres = [...banco]; }   // agotado: se reinicia
  const q = banco.find(x => x.id === process.env.IG_IMPACTO_ID) ?? libres[0];
  if (!process.env.IG_IMPACTO_ID) estado[clave] = [...(estado[clave] ?? []), q.id];
  const tl = esSiNo ? lineaDeTiempoSiNo() : lineaDeTiempoRuleta();
  const frames = await capturarFotogramas(esSiNo ? reelSiNo(q, tl) : reelRuleta(q, tl), { duracion: tl.duracion, fps: 30, dir });
  const pistas = [
    { fichero: audio('boom.mp3'), t: 0, volumen: 0.6 },
    { fichero: audio('boom.mp3'), t: tl.tRev, volumen: 0.8 },
    { fichero: audio('correct_answer.mp3'), t: tl.tRev + 0.05, volumen: 0.6 },
    ...(esSiNo
      ? [...[0, 1, 2].map(i => ({ fichero: audio('tap.mp3'), t: tl.tCuenta + i * tl.paso, volumen: 0.9 })), { fichero: audio('pop.mp3'), t: tl.tRazon, volumen: 0.6 }]
      : [{ fichero: audio('riser.mp3'), t: tl.tFreno - 0.4, volumen: 0.5, hasta: 2 }]),
  ];
  const musica = estado.reel_idx % 2 === 0
    ? { fichero: audio('musica-launch.mp3'), desde: 8.4, volumen: 0.22 }
    : { fichero: audio('musica-tap.mp3'), desde: 14.32, volumen: 0.22 };
  estado.reel_idx = (estado.reel_idx ?? 0) + 1;
  montarReel({ dirFrames: frames, fps: 30, duracion: tl.duracion, salida: path.join(dir, 'reel.mp4'), musica, pistas });
  const respuesta = esSiNo ? q.veredicto.charAt(0) + q.veredicto.slice(1).toLowerCase() : q.opciones[q.correcta].toLowerCase();
  const caption = [
    esSiNo ? `${q.pregunta} Responde antes de que acabe la cuenta atrás ⏱️` : `✋ Páralo en la correcta: ${q.pregunta}`,
    q.razon.toLowerCase().startsWith(respuesta.toLowerCase()) || !esSiNo ? `Respuesta: ${q.razon}` : `Respuesta: ${respuesta}. ${q.razon}`,
    `📖 ${q.ley_larga}.`,
    esSiNo ? '💬 ¿Acertaste? Cuéntalo en comentarios, sin trampas.' : '💬 ¿Cuántos intentos te ha costado pararlo en la buena?',
    bloqueFinal,
  ].join('\n\n');
  guardarMeta({ formato: 'reel', video: 'reel.mp4', duracion: tl.duracion, portada_ms: Math.round(tl.tPortada * 1000),
    con_voz: false, impacto: q.id, caption });

} else if (tipo === 'reel_que_es') {
  // «¿SABRÍAS DECIR QUÉ…?»: quiz visual con las ilustraciones del Laboratorio (ver plantillas-reel.mjs).
  let libres = QUE_ES.filter(x => !(estado.usados_que_es ?? []).includes(x.id));
  if (!libres.length) { estado.usados_que_es = []; libres = [...QUE_ES]; }   // agotado: se reinicia
  const q = QUE_ES.find(x => x.id === process.env.IG_QUE_ES_ID) ?? libres[0];
  if (!process.env.IG_QUE_ES_ID || process.env.IG_RADAR_ELIGIO) estado.usados_que_es = [...(estado.usados_que_es ?? []), q.id];
  const res = await fetch(q.imagen);
  if (!res.ok) throw new Error(`imagen ${q.imagen}: ${res.status}`);
  const img = 'data:image/webp;base64,' + Buffer.from(await res.arrayBuffer()).toString('base64');
  const tl = lineaDeTiempoQueEs({ cronometro: 5, revelacion: q.revelacion });
  const frames = await capturarFotogramas(reelQueEs({ ...q, img }, tl), { duracion: tl.duracion, fps: 24, dir });
  const pistas = [
    { fichero: audio('whoosh.mp3'), t: tl.tImagen, volumen: 0.4 },
    ...tl.tOpciones.map(t => ({ fichero: audio('pop.mp3'), t, volumen: 0.8 })),
    ...Array.from({ length: tl.cronometro }, (_, k) => ({ fichero: audio('tap.mp3'), t: tl.tCrono + k, volumen: k >= tl.cronometro - 3 ? 1 : 0.45 })),
    { fichero: audio('correct_answer.mp3'), t: tl.tRespuesta, volumen: 0.8 },
  ];
  const musica = estado.reel_idx % 2 === 0
    ? { fichero: audio('musica-tap.mp3'), desde: 14.32, volumen: 0.15 }
    : { fichero: audio('musica-launch.mp3'), desde: 8.4, volumen: 0.15 };
  montarReel({ dirFrames: frames, fps: 24, duracion: tl.duracion, salida: path.join(dir, 'reel.mp4'), musica, pistas });
  const caption = [
    q.titular,
    // En los autores la pista ES el titular de la idea: no se repite.
    ...(q.titular.includes(q.pista.replace(/[«»]/g, '')) ? [] : [`🔎 ${q.pista}`]),
    '💬 Comenta tu letra (A, B o C) y mándaselo a quien esté opositando contigo.',
    `📚 Esta y más, ilustradas, en el Laboratorio de BluCop (${q.kicker.split(' · ')[0].toLowerCase().replace('tema', 'Tema')}).`,
    bloqueFinal,
  ].join('\n\n');
  guardarMeta({ formato: 'reel', video: 'reel.mp4', duracion: tl.duracion, portada_ms: Math.round(tl.tPortada * 1000),
    con_voz: false, que_es: q.id, serie: q.serie, respuesta_correcta: 'ABC'[q.correcta], caption });

} else if (tipo === 'reel_concepto') {
  // «EL CONCEPTO DEL DÍA»: la pieza que más reparte de la cuenta (ver plantillas-reel.mjs).
  // Sin voz a propósito, como el original: música suave y un pop cuando se dibuja el subrayado.
  let libres = CONCEPTOS.filter(x => !(estado.usados_conceptos_dia ?? []).includes(x.id));
  if (!libres.length) { estado.usados_conceptos_dia = []; libres = [...CONCEPTOS]; }   // agotado: se reinicia
  // IG_CONCEPTO_ID: la otra máquina ya eligió el de hoy y aquí solo se vuelve a renderizar.
  const c = CONCEPTOS.find(x => x.id === process.env.IG_CONCEPTO_ID) ?? libres[0];   // en orden: el banco alterna leyes
  if (!process.env.IG_CONCEPTO_ID || process.env.IG_RADAR_ELIGIO) estado.usados_conceptos_dia = [...(estado.usados_conceptos_dia ?? []), c.id];
  const tl = lineaDeTiempoConcepto(c.cita);
  const frames = await capturarFotogramas(reelConcepto(c, tl), { duracion: tl.duracion, fps: 24, dir });
  const musica = estado.reel_idx % 2 === 0
    ? { fichero: audio('musica-tap.mp3'), desde: 14.32, volumen: 0.18 }
    : { fichero: audio('musica-launch.mp3'), desde: 8.4, volumen: 0.18 };
  montarReel({ dirFrames: frames, fps: 24, duracion: tl.duracion, salida: path.join(dir, 'reel.mp4'), musica,
    pistas: [{ fichero: audio('pop.mp3'), t: tl.tSubrayado, volumen: 0.5 }] });
  const caption = [
    `🧠 El concepto del día: ${c.titular}`,
    `«${c.cita}»\n— ${c.ley_larga}`,
    c.contexto,
    `💬 ${c.pregunta}`,
    `📚 Lo tienes en BluCop, en el bloque de ${c.bloque}.`,
    bloqueFinal,
  ].join('\n\n');
  guardarMeta({ formato: 'reel', video: 'reel.mp4', duracion: Math.round(tl.duracion * 10) / 10,
    portada_ms: Math.round(tl.tPortada * 1000), con_voz: false, concepto: c.id, ley: c.ley_id, articulo: c.articulo_num, caption });

} else if (tipo === 'reel_dato') {
  // «EL DATO» (jueves): una cifra REAL contada del banco de exámenes oficiales (o, cuando
  // datos_oposicion.mjs tenga entradas verificadas, un dato público de la oposición). El
  // contador rueda de 0 a la cifra, la voz lo lee, tres cifras de apoyo y "¿Lo llevas? SÍ/NO".
  const modos = DATOS_OPOSICION.length ? [...MODOS_DATOS, 'publico'] : MODOS_DATOS;
  // IG_DATO_MODO=publico|mas|tema|menos fija el modo (solo para probar a mano; no mueve la rotación real).
  const modo = (modos.includes(process.env.IG_DATO_MODO) && process.env.IG_DATO_MODO) || modos[(estado.datos_idx ?? 0) % modos.length];
  estado.datos_idx = (estado.datos_idx ?? 0) + 1;
  let base, publico = null;
  if (modo === 'publico') {
    const i = (estado.datos_publico_idx ?? 0) % DATOS_OPOSICION.length;
    publico = DATOS_OPOSICION[i]; estado.datos_publico_idx = i + 1; base = { modo, anios: [] };
  } else base = await traerDatos(modo);
  const dato = prepararDato(base, publico);

  const OPC_VOZ = { rate: '+14%' };
  const [voz1, voz2, vozFin] = sintetizarSecuencia([dato.voz1, dato.voz2, '¿Lo llevas? Comenta sí o no.'],
    ['voz-dato.mp3', 'voz-apoyo.mp3', 'voz-fin.mp3'].map(f => path.join(dir, f)), OPC_VOZ);
  const dur = f => (f ? duracionAudio(f) : 0);
  const tl = lineaDeTiempoDato({ d1: dur(voz1), d2: dur(voz2), dFin: dur(vozFin), nApoyo: dato.apoyo.length });

  const html = reelDato(dato, tl);
  const frames = await capturarFotogramas(html, { duracion: tl.duracion, fps: 24, dir });

  const nTaps = Math.floor(tl.roll / 0.2);
  const pistas = [
    { fichero: audio('whoosh.mp3'), t: Math.max(0, tl.tCont - 0.15), volumen: 0.45 },
    // Un tap suave cada ~0,2 s mientras el contador rueda, y un pop al clavar la cifra.
    ...Array.from({ length: nTaps }, (_, k) => ({ fichero: audio('tap.mp3'), t: tl.tCont + k * 0.2, volumen: 0.35 })),
    { fichero: audio('pop.mp3'), t: tl.tCont + tl.roll, volumen: 0.8 },
    ...tl.tApoyo.map(t => ({ fichero: audio('pop.mp3'), t, volumen: 0.9 })),
    { fichero: audio('riser.mp3'), t: Math.max(0, tl.tRiser), volumen: 0.6 },
    { fichero: audio('boom.mp3'), t: tl.tFin + 0.2, volumen: 0.45 },
  ];
  if (voz1) pistas.push({ fichero: voz1, t: tl.tVoz, volumen: 1 });
  if (voz2) pistas.push({ fichero: voz2, t: tl.tVoz2, volumen: 1 });
  if (vozFin) pistas.push({ fichero: vozFin, t: tl.tVozFin, volumen: 1 });
  const musica = estado.reel_idx % 2 === 0
    ? { fichero: audio('musica-tap.mp3'), desde: 14.32, volumen: 0.15 }
    : { fichero: audio('musica-launch.mp3'), desde: 8.4, volumen: 0.15 };
  montarReel({ dirFrames: frames, fps: 24, duracion: tl.duracion, salida: path.join(dir, 'reel.mp4'), musica, pistas,
    vozRango: voz1 ? [tl.tVoz, tl.tVozFin + dur(vozFin)] : null });

  // Caption con el dato en texto (el mismo que montaba el carrusel `datos`).
  let extra;
  if (publico) extra = `📊 ${publico.titular} (Fuente: ${publico.fuente}).`;
  else if (modo === 'tema') extra = `📊 Tema ${base.tema} · ${base.titulo}: ${base.totalTema} preguntas en ${base.porAnio.length} exámenes oficiales (${base.posicion}º de ${base.nTemas}).`;
  else extra = `📊 ${base.total} preguntas oficiales (${Math.min(...base.anios)}-${Math.max(...base.anios)}) contadas tema a tema. ${modo === 'mas' ? 'Los que más caen' : 'Los que menos caen'}: ${base.ranking.slice(0, 3).map(r => `Tema ${r.tema} (${r.n})`).join(' · ')}.`;
  guardarMeta({ formato: 'reel', video: 'reel.mp4', duracion: Math.round(tl.duracion * 10) / 10,
    portada_ms: Math.round(tl.tPortada * 1000), con_voz: !!voz1, modo, cifra: dato.cifra, tema: base.tema ?? null,
    ranking: base.ranking ?? null,
    caption: montarCaption(elegir(GANCHOS.reel_dato, rng), extra) + '\n\n' + bloqueFinal });

} else if (tipo === 'test_5') {
  // Carrusel de 8: portada + 5 preguntas oficiales (una por slide) + soluciones + cierre.
  const preguntas = await traerPregunta({ maxEnunciado: 150, maxOpcion: 70, n: 5 });
  const anios = [...new Set(preguntas.map(p => p.anio_examen).filter(Boolean))];
  const nombres = ['1-portada.jpg', ...preguntas.map((_, i) => `${i + 2}-pregunta.jpg`), '7-soluciones.jpg', CIERRE];
  await renderizar(
    [T.slidePortadaTest({ anios, n: 5 }), ...preguntas.map((p, i) => T.slidePreguntaNumerada(p, i, 5)),
     T.slideSoluciones(preguntas), T.slideCierre('test_5', { plazas, dato: '+45.000 preguntas y simulacros con nota real' })],
    nombres);
  const letras = ['A', 'B', 'C', 'D'];
  guardarMeta({ formato: 'carrusel', slides: nombres, anios,
    respuestas: preguntas.map(p => letras[p.opciones.findIndex(o => o.correcta)]),
    caption: montarCaption(elegir(GANCHOS.test_5, rng)) + '\n\n' + bloqueFinal });

} else if (tipo === 'repaso_tema') {
  // Carrusel de 8: portada + 6 claves (una por slide, grande) + cierre.
  const t = await traerRepasoTema(6);
  const nombres = ['1-portada.jpg', ...t.claves.map((_, i) => `${i + 2}-clave.jpg`), CIERRE];
  await renderizar(
    [T.slidePortadaRepaso({ tema: t.tema, titulo: t.titulo, n: t.claves.length }),
     ...t.claves.map((c, i) => T.slideClave(c, i, t.claves.length, t.tema)),
     T.slideCierre('repaso_tema', { plazas, dato: 'el temario completo, tema a tema' })],
    nombres);
  guardarMeta({ formato: 'carrusel', slides: nombres, tema: t.tema,
    caption: montarCaption(elegir(GANCHOS.repaso_tema, rng), `📚 Tema ${t.tema} · ${t.titulo}`) + '\n\n' + bloqueFinal });

} else if (tipo === 'datos') {
  // Carrusel de datos reales: rota entre lo que más cae, un tema en cifras y lo que menos cae.
  const modo = MODOS_DATOS[(estado.datos_idx ?? 0) % MODOS_DATOS.length];
  estado.datos_idx = (estado.datos_idx ?? 0) + 1;
  const d = await traerDatos(modo);
  let slides, nombres, extra;
  if (modo === 'tema') {
    slides = [T.slideDatosPortada({ modo, anios: d.anios, total: d.total }),
      T.slideTemaEnCifras({ tema: d.tema, titulo: d.titulo, total: d.totalTema, porAnio: d.porAnio, posicion: d.posicion, nTemas: d.nTemas, totalBanco: d.totalBanco })];
    nombres = ['1-portada.jpg', '2-cifras.jpg'];
    if (d.claves.length === 3) { slides.push(T.slideTresClaves({ tema: d.tema, titulo: 'Lo que no puedes fallar', claves: d.claves })); nombres.push('3-claves.jpg'); }
    extra = `📊 Tema ${d.tema} · ${d.titulo}: ${d.totalTema} preguntas en ${d.porAnio.length} exámenes oficiales (${d.posicion}º de ${d.nTemas}).`;
  } else {
    slides = [T.slideDatosPortada({ modo, anios: d.anios, total: d.total }), T.slideRankingTemas({ ranking: d.ranking, total: d.total, modo, anios: d.anios })];
    nombres = ['1-portada.jpg', '2-ranking.jpg'];
    extra = `📊 ${d.total} preguntas oficiales (${Math.min(...d.anios)}-${Math.max(...d.anios)}) contadas tema a tema.`;
  }
  slides.push(T.slideCierre('datos', { plazas, dato: 'los exámenes oficiales en PDF: blucop.es/examenes' }));
  nombres.push(CIERRE);
  await renderizar(slides, nombres);
  guardarMeta({ formato: 'carrusel', slides: nombres, modo, ranking: d.ranking ?? null, tema: d.tema ?? null,
    caption: montarCaption(elegir(GANCHOS.datos, rng), extra) + '\n\n' + bloqueFinal });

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

} else if (tipo === 'reel_historia') {
  // Historia de Lucas: vídeo ya montado + texto propio (no pide «comenta tu letra antes de ver
  // la respuesta»: aquí la respuesta se cuenta dentro del vídeo).
  if (!historiaLucas) throw new Error('No hay ninguna historia de Lucas sin publicar (lucas/calendario.json + lucas/videos/)');
  const h = historiaLucas;
  copyFileSync(videoLucas(h), path.join(dir, 'reel.mp4'));
  estado.usadas_lucas = [...(estado.usadas_lucas ?? []), h.slug];
  const texto = [process.env.IG_GANCHO_RADAR || h.gancho, h.contexto,
    [h.pie, '📤 Mándaselo a quien oposita contigo.', '🔖 Guárdalo para repasarlo antes del examen.'].filter(Boolean).join('\n')].join('\n\n');
  guardarMeta({ formato: 'reel', video: 'reel.mp4', lucas: h.slug, ...(Number.isFinite(h.portada_ms) ? { portada_ms: h.portada_ms } : {}),
    caption: texto + '\n\n' + bloqueFinal });

} else if (tipo === 'reel_anuncio') {
  const candidatos = (await Promise.all(ANUNCIOS.map(asegurarMedia))).filter(Boolean);
  if (!candidatos.length) throw new Error('No hay anuncios MP4 (ni en el Escritorio ni en ig-posts/media/)');
  const video = candidatos[estado.reel_idx % candidatos.length];
  copyFileSync(video, path.join(dir, 'reel.mp4'));
  guardarMeta({ formato: 'reel', video: 'reel.mp4', origen: path.basename(video),
    caption: montarCaption(elegir(GANCHOS.reel_anuncio, rng)) + '\n\n' + bloqueFinal });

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

// Con IG_NO_GUARDAR_ESTADO=1 se puede generar a mano para mirar el resultado sin "gastar"
// contenido ni mover los índices de rotación (la fuente de verdad del estado es Supabase).
if (!process.env.IG_NO_GUARDAR_ESTADO) await guardarEstado(estado);
console.log(dir);
