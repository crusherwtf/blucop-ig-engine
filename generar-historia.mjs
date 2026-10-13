// Genera la HISTORIA en vídeo del día (1080x1920, 10-15 s, con sonido) para Instagram.
//
//   node generar-historia.mjs               → la de hoy (Madrid)
//   node generar-historia.mjs 2026-12-06    → la de una fecha concreta
//   IG_NO_GUARDAR_ESTADO=1 node generar-historia.mjs 2026-12-06   → ensayo sin gastar contenido
//
// El tipo sale de historias/calendario.json (si la fecha no está, del ritmo semanal por
// defecto, historias/ritmo.mjs). Deja `cola/<fecha>-<tipo>/historia.mp4` + meta.json +
// caption.txt e imprime la carpeta por stdout, como generar.mjs. Las stories NO admiten
// caption, enlaces ni stickers en la API: todo el texto va dentro del vídeo; el caption de
// meta.json es solo para el registro.
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { RAIZ, sql, hoyMadrid, asegurarDir, leerEstado, guardarEstado, rngConSemilla, elegir } from './lib/util.mjs';
import { capturarFotogramas, montarReel } from './lib/reel.mjs';
import { FRASES_MOTIVACION } from './copys.mjs';
import { entradaPorDefecto } from './historias/ritmo.mjs';
import * as H from './plantillas-historia.mjs';

// En el Mac, el python3 del sistema (/usr/bin) es el que trae edge-tts; el de Homebrew no.
process.env.PATH = `/usr/bin:${process.env.PATH}`;

const fecha = process.argv[2] ?? hoyMadrid();
if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) throw new Error(`Fecha no válida: ${fecha}`);
const dia = Math.floor(Date.parse(fecha + 'T12:00:00Z') / 86400000);   // día absoluto: rotaciones sin estado

const fichero = path.join(RAIZ, 'historias', 'calendario.json');
const calendario = existsSync(fichero) ? JSON.parse(readFileSync(fichero, 'utf8')) : [];
const entrada = calendario.find(e => e.fecha === fecha) ?? entradaPorDefecto(fecha);
const { tipo, params = {} } = entrada;
console.error(`Historia ${fecha}: ${tipo}${calendario.some(e => e.fecha === fecha) ? '' : ' (por defecto: no está en el calendario)'}`);

const estado = await leerEstado();
const dir = asegurarDir(path.join(RAIZ, 'cola', `${fecha}-${tipo}`));
const ctx = { dir, fecha, dia, params };
const ids = l => l.map(id => `'${id}'`).join(',');

// ── Contenido ──────────────────────────────────────────────────────────────
// Pregunta oficial (misma consulta que traerPregunta de generar.mjs, pero devuelve varias
// candidatas: la plantilla se queda con la primera cuya locución cabe en la ventana).
// Se excluyen las ya usadas por el motor (usadas_preguntas) y por las historias (hist_usadas).
async function candidatasPregunta() {
  const fuera = [...(estado.usadas_preguntas ?? []), ...(estado.hist_usadas ?? [])];
  const usadas = fuera.length ? `and p.id not in (${ids(fuera)})` : '';
  const temas = [].concat(params.filtro_tema ?? []).filter(Number.isFinite);
  const filtroTema = temas.length ? `and p.tema_numero in (${temas.join(',')})` : '';
  // El tema 2-3 del banco mezcla preguntas que no son de la Constitución: se exige además que el enunciado lo sea.
  const filtroTexto = params.enunciado_regex ? `and p.enunciado ~* '${String(params.enunciado_regex).replace(/'/g, "''")}'` : '';
  const filas = await sql(`
    select p.id, p.enunciado, p.explicacion, p.es_examen_oficial, p.anio_examen, p.tema_numero,
           json_agg(json_build_object('texto', r.texto, 'correcta', r.es_correcta) order by r.letra) as opciones
    from preguntas p join respuestas r on r.pregunta_id = p.id
    where p.activo and coalesce(p.entra_en_oposicion, true)
      and coalesce(p.calidad_score_v2, 5) >= 4
      and length(p.enunciado) between 40 and 150
      and length(coalesce(p.explicacion, '')) > 25
      and p.es_examen_oficial and p.oposicion_codigo = 'escala_basica' ${filtroTema} ${filtroTexto} ${usadas}
    group by p.id
    having bool_and(length(r.texto) < 70) and count(*) in (3, 4) and bool_or(r.es_correcta)
    order by random() limit 12;`);
  if (!filas.length) throw new Error('Sin preguntas candidatas para la historia');
  return filas;
}

// Serie numérica/de letras de psicotecnicos_preguntas (misma consulta que traerPsicoTexto).
const BLOQUES_SERIE = ['serie_numerica', 'serie_letras'];
async function traerPsicoSerie() {
  const gastadas = estado.usadas_psicos ?? [];
  for (let intento = 0; intento < 6; intento++) {
    const usadas = gastadas.length ? `and id not in (${ids(gastadas)})` : '';
    const filas = await sql(`
      select id, bloque, enunciado, opciones, solucion, explicacion from psicotecnicos_preguntas
      where imagen_url is null and not coalesce(use_table, false)
        and bloque in (${BLOQUES_SERIE.map(b => `'${b}'`).join(',')})
        and length(enunciado) between 20 and 170 and length(coalesce(explicacion, '')) > 30
        and jsonb_typeof(opciones) = 'array' and jsonb_array_length(opciones) = 4 ${usadas}
      order by random() limit 1;`);
    const f = filas[0];
    if (!f) break;
    gastadas.push(f.id);
    const ops = f.opciones.map(o => String(o));
    const idx = 'abcd'.indexOf(String(f.solucion).toLowerCase());
    const [enun, ...resto] = f.enunciado.split(/\n+/).map(x => x.trim()).filter(Boolean);
    const serieTxt = resto.join(' ');
    const serie = /_{2,}|\?/.test(serieTxt) && serieTxt.includes(',') ? serieTxt.split(',').map(x => x.trim()).filter(Boolean) : null;
    if (!serie || serie.length < 4 || serie.length > 8 || serie.some(x => x.length > 7) || ops.some(o => o.length > 16) || idx < 0) continue;
    estado.usadas_psicos = [...new Set([...(estado.usadas_psicos ?? []), f.id])];
    return { id: f.id, bloque: f.bloque, enunciado: enun, serie, explicacion: f.explicacion,
      opciones: ops.map((t, i) => ({ texto: t, correcta: i === idx })) };
  }
  throw new Error('Sin series psicotécnicas candidatas');
}

// Datos del banco calculados en vivo. Rota por día absoluto entre cuatro formas de contarlo.
async function traerDato() {
  const base = `from preguntas p where p.es_examen_oficial and p.oposicion_codigo = 'escala_basica' and p.activo and p.tema_numero is not null`;
  const anios = (await sql(`select distinct p.anio_examen as anio ${base} and p.anio_examen is not null order by 1;`)).map(r => r.anio);
  const rango = `${anios[0]}-${anios.at(-1)}`;
  const porAnioDe = async tema => {
    const filas = await sql(`select p.anio_examen as anio, count(*)::int as n ${base} ${tema ? `and p.tema_numero = ${tema}` : ''} group by 1;`);
    return anios.map(a => ({ a, n: filas.find(f => f.anio === a)?.n ?? 0 }));
  };
  const ranking = await sql(`
    select p.tema_numero as tema, count(*)::int as n, coalesce(max(e.titulo), '') as titulo
    from preguntas p left join esquemas e on e.numero = p.tema_numero
    where p.es_examen_oficial and p.oposicion_codigo = 'escala_basica' and p.activo and p.tema_numero is not null
    group by p.tema_numero order by n desc, p.tema_numero;`);
  const etiquetaTema = r => `Tema ${r.tema}${r.titulo ? ` · ${r.titulo}` : ''}`;
  const fuenteEx = 'Fuente: exámenes oficiales · blucop.es/examenes';
  const modo = ['a', 'b', 'c', 'd'][dia % 4];

  if (modo === 'a') {
    const top = ranking[0];
    return { modo, chip: 'EL TEMA QUE MÁS CAE', valor: top.n, anios: await porAnioDe(top.tema), fuente: fuenteEx,
      etiqueta: `preguntas de <b>${H_esc(etiquetaTema(top))}</b> en los exámenes oficiales ${rango}. Es el tema que más cae.` };
  }
  if (modo === 'b') {
    const total = ranking.reduce((s, r) => s + r.n, 0);
    return { modo, chip: 'EXÁMENES OFICIALES EN CIFRAS', valor: total, anios: await porAnioDe(null), fuente: fuenteEx,
      etiqueta: `preguntas reales de los exámenes oficiales de Escala Básica ${rango}. Todas, en BluCop.` };
  }
  if (modo === 'c') {
    const elegido = elegir(ranking.slice(0, 15), rngConSemilla(fecha + 'dato'));
    return { modo, chip: `TEMA ${elegido.tema} EN LOS EXÁMENES`, valor: elegido.n, anios: await porAnioDe(elegido.tema), fuente: fuenteEx,
      etiqueta: `preguntas de <b>${H_esc(etiquetaTema(elegido))}</b> han caído en los exámenes oficiales ${rango}.` };
  }
  // d: el tamaño del banco (cuenta real). Alterna preguntas de test y psicotécnicos.
  const nPreguntas = (await sql(`select count(*)::int as n from preguntas where activo;`))[0].n;
  const nPsico = (await sql(`select count(*)::int as n from psico_preguntas;`))[0].n;
  const nOficiales = ranking.reduce((s, r) => s + r.n, 0);
  const conPsico = Math.floor(dia / 4) % 2 === 1;
  return conPsico
    ? { modo, chip: 'BLUCOP EN CIFRAS', valor: nPsico, anios: null, fuente: 'Fuente: banco de preguntas BluCop · blucop.es',
        etiqueta: 'psicotécnicos con solución para entrenar contrarreloj.',
        pills: [`${miles(nPreguntas)} preguntas de test`, `${miles(nOficiales)} de examen oficial`] }
    : { modo, chip: 'BLUCOP EN CIFRAS', valor: nPreguntas, anios: null, fuente: 'Fuente: banco de preguntas BluCop · blucop.es',
        etiqueta: 'preguntas de test para practicar tu oposición, con su explicación.',
        pills: [`${miles(nOficiales)} de examen oficial`, `${miles(nPsico)} psicotécnicos`] };
}
const H_esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const miles = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

// Artículo literal de flashcards (concepto_titulo 'Art. N' / 'Art. N.M — nombre'). La norma sale
// de norma_referencia si existe; si no, de concepto_referencia ('Art. 54 CE'); si no, del tema.
const NORMAS = {
  CE: 'Constitución Española', CP: 'Código Penal · LO 10/1995', CC: 'Código Civil', LECrim: 'Ley de Enjuiciamiento Criminal',
  'LO 2/1986': 'LO 2/1986 (FCS)', 'LO 4/2000': 'LO 4/2000 (Extranjería)', 'LO 4/2015': 'LO 4/2015 (Seg. Ciudadana)',
  'LO 1/2004': 'LO 1/2004 (V. Género)', 'RDL 5/2015': 'RDL 5/2015 (EBEP)', 'Ley 4/2015': 'Ley 4/2015 (Víctima)',
  'Ley 5/2014': 'Ley 5/2014 (Seg. Privada)', 'Ley 12/2009': 'Ley 12/2009 (Asilo)', TFUE: 'TFUE', TUE: 'TUE', RGPD: 'RGPD',
};
const NORMA_POR_TEMA = { 2: 'Constitución Española', 3: 'Constitución Española', 16: 'Código Penal · LO 10/1995', 17: 'Código Penal · LO 10/1995',
  18: 'Código Penal · LO 10/1995', 19: 'Código Penal · LO 10/1995', 20: 'Código Penal · LO 10/1995', 21: 'Ley de Enjuiciamiento Criminal' };
function normaLegible({ concepto_referencia: ref, norma_referencia: norma, tema_numero: tema }) {
  const sinArt = String(ref ?? '').replace(/^Art\.?\s*[0-9a-zA-Zºª.]+(\s+(bis|ter|quater))?\s*/i, '').trim();
  const clave = String(norma ?? '').trim() || sinArt;
  return (NORMAS[clave] ?? (clave || NORMA_POR_TEMA[tema] || '')).toUpperCase();
}
// Frase completa: mayúscula inicial, un verbo conjugado típico, 70-220 caracteres, termina en punto,
// paréntesis equilibrados y un nombre de artículo con sentido.
const RE_VERBO = /\b(es|son|será|serán|corresponde|corresponderá|podrá|podrán|deberá|deberán|tiene|tienen|garantiza|garantizan|reconoce|reconocen|se|está|están|puede|pueden|ejerce|ejercen|constituye|establece|existe|regula|impondrá|castigará|incurrirá|hay|han|ha|serán)\b/;
function articuloLimpio(f) {
  const t = f.respuesta_texto.replace(/\s+/g, ' ').trim();
  const nombre = (f.concepto_titulo.split(/\s+[—–-]\s+/)[1] ?? '').trim();
  return t.length >= 70 && t.length <= 220 && /^[A-ZÁÉÍÓÚÑ¿]/.test(t) && /[.]$/.test(t) && RE_VERBO.test(t)
    && (t.match(/\(/g) ?? []).length === (t.match(/\)/g) ?? []).length && !/[…]|\.\.\./.test(t) && nombre.length >= 8;
}
async function candidatasArticulo() {
  const fuera = estado.hist_articulos ?? [];
  const usadas = fuera.length ? `and id not in (${ids(fuera)})` : '';
  const fijo = typeof params.articulo_fijo === 'string' ? params.articulo_fijo.replace(/'/g, '') : null;
  const base = `activo and coalesce(validada, true) and concepto_titulo ~ '^Art\\. [0-9]+(\\.[0-9]+)? [—–-] ' and length(respuesta_texto) between 70 and 220
    and respuesta_texto ~ '^[A-ZÁÉÍÓÚÑ¿]' and respuesta_texto !~ '\\([a-zñ ]+:' and respuesta_texto !~* '^(el|la) art[ií]culo' and respuesta_texto !~* 'establece que|según el art' ${usadas}`;
  const columnas = 'id, concepto_titulo, concepto_referencia, norma_referencia, respuesta_texto, tema_numero';
  const consulta = where => sql(`select ${columnas} from flashcards where ${base} ${where}
    order by ${fijo ? 'length(respuesta_texto)' : '(length(respuesta_texto) > 150), random()'} limit 15;`);
  let filas;
  if (fijo) filas = await consulta(`and concepto_referencia = '${fijo}' and respuesta_texto ~ '^España se constituye'`);
  else {
    filas = (await consulta('')).filter(articuloLimpio);
    // Sin candidato limpio entre 15: cae a un artículo de la Constitución (temas 2-3).
    if (!filas.length) filas = (await consulta('and tema_numero in (2,3)')).filter(articuloLimpio);
  }
  if (!filas.length) throw new Error('Sin artículos candidatos');
  return filas.map(f => {
    const [cabeza, ...resto] = f.concepto_titulo.split(/\s+[—–-]\s+/);
    const subtitulo = resto.join(' — ').replace(/\s*\((?:[IVX]+|síntesis)\)\s*$/i, '').trim();
    return { id: f.id, titulo: cabeza.trim(), subtitulo, norma: normaLegible(f), texto: f.respuesta_texto.replace(/\s+/g, ' ').trim() };
  });
}

// ── Construcción ───────────────────────────────────────────────────────────
let r;
if (tipo === 'h_pregunta') {
  r = await H.construirPregunta(await candidatasPregunta(), ctx);
  estado.hist_usadas = [...(estado.hist_usadas ?? []), r.elegido.id];
} else if (tipo === 'h_psico') {
  r = H.construirPsico(await traerPsicoSerie(), ctx);
} else if (tipo === 'h_dato') {
  // `params.dato` permite un dato FIJO desde el calendario (p. ej. una novedad
  // jurisprudencial repetida en días alternos) en vez del dato del banco.
  r = H.construirDato(params.dato ?? await traerDato(), ctx);
} else if (tipo === 'h_articulo') {
  r = await H.construirArticulo(await candidatasArticulo(), ctx);
  if (!params.articulo_fijo) estado.hist_articulos = [...(estado.hist_articulos ?? []), r.elegido.id];
} else if (tipo === 'h_frase') {
  r = H.construirFrase(FRASES_MOTIVACION[dia % FRASES_MOTIVACION.length], ctx);
} else if (tipo === 'h_cuenta_atras') {
  const objetivo = params.objetivo ?? (await import('./historias/ritmo.mjs')).objetivoDeMes(fecha);
  r = H.construirCuentaAtras(objetivo, ctx);
} else if (tipo === 'h_especial') {
  if (!params.titulo) throw new Error('h_especial sin params.titulo');
  r = H.construirEspecial(params, ctx);
} else {
  throw new Error(`Tipo de historia desconocido: ${tipo}`);
}

const frames = await capturarFotogramas(r.html, { duracion: r.duracion, fps: 24, dir });
montarReel({ dirFrames: frames, fps: 24, duracion: r.duracion, salida: path.join(dir, 'historia.mp4'),
  musica: r.musica, pistas: r.pistas, vozRango: r.vozRango });

const caption = `Historia diaria (${tipo}). ${r.resumen}`.slice(0, 900);
const meta = { fecha, tipo, formato: 'historia_video', video: 'historia.mp4', duracion: Math.round(r.duracion * 10) / 10,
  con_voz: !!r.con_voz, caption };
writeFileSync(path.join(dir, 'meta.json'), JSON.stringify(meta, null, 2));
writeFileSync(path.join(dir, 'caption.txt'), caption);

// Con IG_NO_GUARDAR_ESTADO=1 se puede generar a mano para mirar el resultado sin "gastar" contenido.
if (!process.env.IG_NO_GUARDAR_ESTADO) await guardarEstado(estado);
console.log(dir);
