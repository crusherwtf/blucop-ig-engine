// Cliente mínimo de la Messages API de Anthropic (fetch, sin SDK) para el radar.
//   · Haiku clasifica (barato, JSON estricto); Sonnet redacta (ganchos y borradores de dudas).
//   · Sin ANTHROPIC_API_KEY (env o ~/.zshenv) `disponible()` es false y el radar usa los
//     fallbacks deterministas de este mismo fichero (clasificarPorPalabras).
//   · Todo lo que devuelve el modelo se VALIDA en código; lo que no valida se descarta.
//   · ANTHROPIC_BASE_URL permite apuntar a un servidor de pruebas.
import { envDeZshenv } from '../../lib/util.mjs';
import { TEMAS, GANCHOS_TIPO, FORMATOS, CTAS_TIPO, sinTildes } from './comun.mjs';

export const MODELO_CLASIFICAR = 'claude-haiku-5-5';
export const MODELO_REDACTAR = 'claude-sonnet-5-5';

export const disponible = () => !!envDeZshenv('ANTHROPIC_API_KEY');

const pausa = ms => new Promise(r => setTimeout(r, ms));

// POST /v1/messages con reintentos (429 / 5xx / red). Devuelve el texto de la respuesta.
// `schema` (JSON Schema) activa salida estructurada; si la API la rechaza (400 por output_config)
// se repite sin ella y se confía en la validación posterior.
async function mensaje({ modelo, system, usuario, schema, maxTokens = 4000, effort = 'low' }) {
  const clave = envDeZshenv('ANTHROPIC_API_KEY');
  if (!clave) throw new Error('Falta ANTHROPIC_API_KEY');
  const base = process.env.ANTHROPIC_BASE_URL ?? 'https://api.anthropic.com';
  let conFormato = !!schema;
  let ultimoError;
  for (let intento = 0; intento < 4; intento++) {
    const cuerpo = {
      model: modelo, max_tokens: maxTokens, system,
      messages: [{ role: 'user', content: usuario }],
      output_config: { effort, ...(conFormato ? { format: { type: 'json_schema', schema } } : {}) },
    };
    let res;
    try {
      res = await fetch(`${base}/v1/messages`, {
        method: 'POST',
        headers: { 'x-api-key': clave, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
        body: JSON.stringify(cuerpo),
        signal: AbortSignal.timeout(120_000),
      });
    } catch (e) { ultimoError = e; await pausa(1500 * (intento + 1)); continue; }
    if (res.status === 429 || res.status >= 500) {
      ultimoError = new Error(`Anthropic ${res.status}`);
      await pausa(Number(res.headers.get('retry-after')) * 1000 || 2000 * (intento + 1));
      continue;
    }
    const texto = await res.text();
    if (res.status === 400 && conFormato && /output_config|format|schema/i.test(texto)) { conFormato = false; continue; }
    if (!res.ok) throw new Error(`Anthropic ${res.status}: ${texto.slice(0, 300)}`);
    const j = JSON.parse(texto);
    if (j.stop_reason === 'refusal') throw new Error('La API rechazó la petición (refusal)');
    if (j.stop_reason === 'max_tokens') throw new Error('Respuesta cortada por max_tokens');
    return (j.content ?? []).filter(b => b.type === 'text').map(b => b.text).join('');
  }
  throw ultimoError ?? new Error('Anthropic: sin respuesta');
}

// Extrae un objeto JSON del texto (tolera ```json … ``` o texto alrededor).
function jsonDe(texto) {
  const t = String(texto).trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  try { return JSON.parse(t); } catch { /* sigue */ }
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a >= 0 && b > a) return JSON.parse(t.slice(a, b + 1));
  throw new Error('La respuesta no es JSON');
}

// ── Fallback sin clave: diccionarios de palabras clave ─────────────────────
const re = (...ps) => new RegExp(ps.join('|'), 'i');
const DICC_TEMA = {
  convocatoria: [[re('nota de corte', 'plazas', 'convocatoria', 'novedades', '\\bboe\\b', 'oferta de empleo', 'calendario', 'notas?\\b.*examen', 'anulad', 'impugn', 'analizamos el examen', 'aprobados'), 2], [re('examen'), 1]],
  duda_legal: [[re('puede la policia', 'se puede grabar', 'se puede', '\\bderechos?\\b', '\\bmulta', '\\bgrabar', '\\bdni\\b', 'es legal', 'es delito', 'detenid', 'cachea', 'obligad', 'denunci'), 2], [re('\\bley\\b', 'legal'), 1]],
  policia_por_dentro: [[re('avila', '\\buip\\b', '\\bgeo\\b', 'goit', '\\bupr\\b', 'eleccion de destino', 'destino', 'sueldo', 'cobran', 'furgon', 'por dentro', 'udyco', 'ufam', 'caninos', 'unidad', 'escuela', 'curso de formacion', 'primer dia', 'guardia civil'), 2]],
  material: [[re('\\barma', 'pistola', 'insignia', '\\bplaca\\b', 'uniforme', 'chaleco', 'esposas', 'senal(es)?\\b', 'vehiculo', 'equipamiento', 'categoria de arma'), 2]],
  articulo: [[re('articulo \\d', '\\bart\\.? ?\\d', 'constitucion', '\\bce\\b', '\\bcp\\b', 'ley organica', 'lecrim', 'concepto'), 2]],
  test: [[re('\\btest\\b', 'acertarias', 'acertar', 'cual es', 'verdadero o falso', 'simulacro', 'trampa', 'pregunta de examen', 'preguntas?\\b'), 2]],
  psico: [[re('psico', '\\bseries?\\b', 'razonamiento', 'matriz', 'matrices', 'intruso', 'atencion y percepcion'), 3]],
  motivacion: [[re('motivacion', 'no te rindas', 'rendi', 'constancia', 'no tienes ganas', 'dias malos', 'ganas de estudiar', 'sueno', 'animo', 'se gana'), 2]],
  historia_personal: [[re('mi historia', 'mi experiencia', 'suspendi', 'te cuento', 'vlog', 'mi organizacion', 'un dia de', 'si yo he podido', 'mi ingreso'), 3]],
};
// Desempate cuando dos temas puntúan igual: el primero de la lista gana.
const PRIORIDAD_TEMA = ['psico', 'historia_personal', 'duda_legal', 'policia_por_dentro', 'material', 'convocatoria', 'articulo', 'motivacion', 'test'];

export function primeraFrase(texto, max = 110) {
  const limpio = String(texto ?? '').replace(/#[\p{L}\p{N}_]+/gu, '').replace(/\s+/g, ' ').trim();
  const m = limpio.match(/^.*?[.!?¿?…](?=\s|$)/u);
  let f = (m && m[0].length >= 12 ? m[0] : limpio);
  // «¿Se puede grabar a la policía?» llega entero; una frase que abre con ¿ cierra en ?
  if (f.startsWith('¿') && !f.includes('?')) { const i = limpio.indexOf('?'); if (i > 0) f = limpio.slice(0, i + 1); }
  return f.length > max ? f.slice(0, max - 1).trimEnd() + '…' : f;
}

export function clasificarPorPalabras(pieza) {
  const crudo = String(pieza.texto ?? '');
  const t = sinTildes(crudo);
  const puntos = {};
  for (const [tema, reglas] of Object.entries(DICC_TEMA)) {
    for (const [r, peso] of reglas) if (r.test(t)) puntos[tema] = (puntos[tema] ?? 0) + peso;
  }
  const tema = Object.keys(puntos).sort((a, b) => (puntos[b] - puntos[a]) || (PRIORIDAD_TEMA.indexOf(a) - PRIORIDAD_TEMA.indexOf(b)))[0] ?? 'otro';

  const inicio = t.slice(0, 80);
  let gancho_tipo;
  if (/novedades|ultima hora|oficial|convocatoria|se ha publicado|cambia/.test(t) && tema === 'convocatoria') gancho_tipo = 'noticia';
  else if (/\b\d+ (cosas|preguntas|consejos|claves|errores|pasos)|checklist|la lista de|lista de/.test(t)) gancho_tipo = 'lista';
  else if (/^\d/.test(inicio) || /\d[\d.]*\s?(plazas|%|euros|€|anos|horas|minutos)/.test(inicio)) gancho_tipo = 'dato_cifra';
  else if (/error|fallan|trampa|cuidado|no cometas|ojo\b/.test(t)) gancho_tipo = 'error_comun';
  else if (/nadie (te )?cuenta|que nadie|la verdad|mentira|polemic|diferencias/.test(t)) gancho_tipo = 'polemica';
  else if (/porra|comenta tu|cuantas (preguntas|aciertas)|aciertas|acertarias|10 segundos|reto/.test(t)) gancho_tipo = 'reto';
  else if (/\?/.test(crudo.slice(0, 70)) || crudo.trim().startsWith('¿')) gancho_tipo = 'pregunta_directa';
  else if (/mi historia|cuando|suspendi|asi (es|viven|trabaja)|vlog|un dia/.test(t)) gancho_tipo = 'historia';
  else gancho_tipo = tema === 'convocatoria' ? 'noticia' : (['test', 'psico'].includes(tema) ? 'reto' : 'historia');

  const propia = pieza.propia || /^blucop/i.test(pieza.cuenta ?? '');
  let formato;
  if (propia) formato = 'animacion';
  else if (/captura|pantalla|la app\b/.test(t)) formato = 'captura_pantalla';
  else if (['test', 'psico', 'articulo'].includes(tema) || /test|pregunta|serie/.test(t)) formato = 'texto_sobre_video';
  else if (['motivacion', 'historia_personal', 'duda_legal', 'policia_por_dentro', 'convocatoria'].includes(tema)) formato = 'cara';
  else formato = 'otro';

  let cta = 'ninguna';
  if (/comenta|dimelo|dejalo en comentarios|cuentame|contesta|responde/.test(t)) cta = 'comentar';
  else if (/comparte|mandaselo|etiqueta|envia(selo)?\b/.test(t)) cta = 'compartir';
  else if (/guarda|guardalo|apuntalo|apunta|📌/.test(t) || /📌/.test(crudo)) cta = 'guardar';
  else if (/sigueme|siguenos|follow|sigue a/.test(t)) cta = 'seguir';
  else if (/enlace|link|bio\b|blucop\.es|descarga/.test(t)) cta = 'enlace';

  return { id_externo: pieza.id_externo, tema, gancho_tipo, gancho_texto: primeraFrase(crudo), formato, cta, con_cara: formato === 'cara', origen: 'palabras' };
}

// ── Clasificación con Haiku ────────────────────────────────────────────────
const SISTEMA_CLASIFICAR = `Clasificas vídeos cortos (TikTok / Instagram) del nicho «oposiciones a Policía Nacional» para un estudio de mercado. Recibes una lista de piezas con su texto (caption) y devuelves, para CADA una, esta ficha en JSON:
- tema (uno de: ${TEMAS.join(', ')}). Guía: convocatoria = examen, plazas, nota de corte, fechas, novedades de la convocatoria; duda_legal = «¿puede la policía…?», derechos, multas, grabar, DNI, calle; policia_por_dentro = unidades, Escuela de Ávila, vehículos, destinos, sueldo, vida del policía; material = armas, insignias, placas, señales, uniformes; articulo = un artículo o concepto jurídico literal; test = pregunta tipo examen o trampa de test; psico = psicotécnicos; motivacion = ánimo, constancia; historia_personal = experiencia propia del creador; otro.
- gancho_tipo (uno de: ${GANCHOS_TIPO.join(', ')}): cómo abre el vídeo/caption.
- gancho_texto: la primera frase gancho tal como aparece en el texto, sin hashtags, máximo 120 caracteres.
- formato (uno de: ${FORMATOS.join(', ')}): lo más probable según el texto y la cuenta.
- cta (uno de: ${CTAS_TIPO.join(', ')}): la llamada a la acción del caption.
- con_cara: true si probablemente sale una persona hablando a cámara.
Usa exactamente los valores permitidos. Devuelve una ficha por pieza, con su id_externo, sin comentarios.`;

const ESQUEMA_CLASIFICAR = {
  type: 'object', additionalProperties: false, required: ['fichas'],
  properties: { fichas: { type: 'array', items: {
    type: 'object', additionalProperties: false,
    required: ['id_externo', 'tema', 'gancho_tipo', 'gancho_texto', 'formato', 'cta', 'con_cara'],
    properties: {
      id_externo: { type: 'string' }, tema: { type: 'string', enum: TEMAS }, gancho_tipo: { type: 'string', enum: GANCHOS_TIPO },
      gancho_texto: { type: 'string' }, formato: { type: 'string', enum: FORMATOS }, cta: { type: 'string', enum: CTAS_TIPO }, con_cara: { type: 'boolean' },
    } } } },
};

// Valida una ficha; las categorías fuera de lista caen a `otro` (o al valor neutro del campo).
function validarFicha(f, pieza) {
  if (!f || typeof f !== 'object') return null;
  const dentro = (v, lista, neutro) => (lista.includes(v) ? v : neutro);
  const gt = typeof f.gancho_texto === 'string' ? f.gancho_texto.replace(/\s+/g, ' ').trim().slice(0, 120) : '';
  return {
    id_externo: pieza.id_externo,
    tema: dentro(f.tema, TEMAS, 'otro'),
    gancho_tipo: dentro(f.gancho_tipo, GANCHOS_TIPO, 'otro'),
    gancho_texto: gt || primeraFrase(pieza.texto),
    formato: dentro(f.formato, FORMATOS, 'otro'),
    cta: dentro(f.cta, CTAS_TIPO, 'ninguna'),
    con_cara: f.con_cara === true,
    origen: 'ia',
  };
}

// piezas: [{id_externo, cuenta, texto, duracion_s, propia}] → una ficha por pieza, mismo orden.
// La IA va en lotes de 25; lo que falle (lote entero o una ficha) se clasifica por palabras clave.
export async function clasificarPiezas(piezas, { lote = 25 } = {}) {
  const salida = new Array(piezas.length);
  for (let i = 0; i < piezas.length; i += lote) {
    const trozo = piezas.slice(i, i + lote);
    let fichas = [];
    try {
      const usuario = 'Piezas a clasificar:\n' + JSON.stringify(trozo.map(p => ({
        id_externo: String(p.id_externo), cuenta: p.cuenta, duracion_s: p.duracion_s ?? null, texto: String(p.texto ?? '').slice(0, 500),
      })));
      const txt = await mensaje({ modelo: MODELO_CLASIFICAR, system: SISTEMA_CLASIFICAR, usuario, schema: ESQUEMA_CLASIFICAR, maxTokens: 8000, effort: 'low' });
      const j = jsonDe(txt);
      fichas = Array.isArray(j) ? j : (j.fichas ?? []);
    } catch (e) { console.error(`  IA: lote ${i / lote + 1} falló (${e.message}); uso palabras clave.`); }
    const porId = new Map(fichas.map(f => [String(f?.id_externo), f]));
    trozo.forEach((p, k) => {
      salida[i + k] = validarFicha(porId.get(String(p.id_externo)), p) ?? clasificarPorPalabras(p);
    });
  }
  return salida;
}

// ── Redacción con Sonnet ───────────────────────────────────────────────────
const EMOJIS = /\p{Extended_Pictographic}/gu;

// Una primera línea de caption (≤ 90 caracteres), sin cifras, en español de España. null si no valida.
// Qué enseña de verdad cada tipo de reel: el gancho tiene que hablar de ESO, no de otra cosa.
const QUE_ES_LA_PIEZA = {
  reel: 'una pregunta oficial de examen animada, con cronómetro y la respuesta explicada',
  reel_trampa: 'una pregunta oficial de examen con palabra trampa (NO, EXCEPTO, SALVO) marcada',
  reel_psico: 'un psicotécnico contrarreloj (series, analogías, lógica)',
  reel_duelo: 'dos conceptos del temario que se confunden, puestos frente a frente («No lo confundas»)',
  reel_numero: 'un verdadero o falso sobre una cifra del temario',
  reel_dato: 'datos reales de qué cae en el examen, sacados del banco de preguntas oficiales',
};
// Un gancho que cuenta una anécdota en primera persona es inventado: BluCop es una app, no una persona.
const RE_ANECDOTA = /\b(ayer|anoche|hoy me|me pasó|lo que pasó|pensé|mi historia|mi primer|cuando yo|yo me|me presenté|aprobé|suspendí)\b/i;
export async function redactarGancho({ gancho_tipo, tema, tipo_motor, ejemplos = [] }) {
  const sistema = `Eres el redactor de BluCop, una app de preparación para la oposición a Policía Nacional (Escala Básica). Escribes la PRIMERA LÍNEA de un caption de Instagram/TikTok: el gancho. Reglas: español de España, tuteo, máximo 90 caracteres, una sola línea, como mucho un emoji, sin hashtags, SIN NINGUNA CIFRA ni porcentaje ni dato inventado (ni dígitos ni números escritos como dato), sin prometer resultados. BluCop es una app, no una persona: PROHIBIDO narrar anécdotas o vivencias en primera persona («ayer pensé…», «cuando me presenté…»); si el gancho ganador es de tipo «historia», plantéalo como la situación del opositor en segunda persona («si te ha pasado que…»). El gancho debe hablar de lo que la pieza enseña de verdad (se te dice abajo), nunca de otra cosa. No copies los ejemplos: inspírate en su mecánica.`;
  const usuario = `Tipo de gancho que está ganando: ${gancho_tipo}\nTema caliente del nicho: ${tema}\nTipo de pieza que vamos a publicar: ${tipo_motor}\nLo que la pieza enseña de verdad: ${QUE_ES_LA_PIEZA[tipo_motor] ?? 'contenido real del temario o del banco de preguntas'}\nEjemplos de ganchos que funcionan en el nicho:\n${ejemplos.slice(0, 5).map(e => `- ${e}`).join('\n') || '- (sin ejemplos)'}\n\nDevuelve JSON: {"gancho": "..."}`;
  const esquema = { type: 'object', additionalProperties: false, required: ['gancho'], properties: { gancho: { type: 'string' } } };
  try {
    const j = jsonDe(await mensaje({ modelo: MODELO_REDACTAR, system: sistema, usuario, schema: esquema, maxTokens: 2000, effort: 'low' }));
    const g = String(j.gancho ?? '').replace(/\s+/g, ' ').trim();
    if (!g || g.length > 90 || /\d/.test(g) || g.includes('#') || (g.match(EMOJIS) ?? []).length > 2 || RE_ANECDOTA.test(g)) return null;
    return g;
  } catch (e) { console.error(`  IA: gancho no redactado (${e.message}).`); return null; }
}

// Elige, entre candidatos del banco, el más afín al tema caliente. → id | null
export async function elegirIdAfin({ tema, ejemplos = [], candidatos }) {
  if (!candidatos?.length) return null;
  const sistema = 'Eliges, de una lista de piezas de contenido de una app de oposiciones a Policía Nacional, la que mejor responde al tema que más se ve en el nicho esta semana. Devuelve solo el id de una de las piezas de la lista.';
  const usuario = `Tema caliente: ${tema}\nEjemplos de piezas ajenas que funcionan:\n${ejemplos.slice(0, 5).map(e => `- ${e}`).join('\n')}\n\nCandidatas:\n${candidatos.map(c => `- ${c.id}: ${c.texto}`).join('\n')}\n\nDevuelve JSON: {"id": "..."}`;
  const esquema = { type: 'object', additionalProperties: false, required: ['id'], properties: { id: { type: 'string', enum: candidatos.map(c => c.id) } } };
  try {
    const j = jsonDe(await mensaje({ modelo: MODELO_CLASIFICAR, system: sistema, usuario, schema: esquema, maxTokens: 1000, effort: 'low' }));
    return candidatos.some(c => c.id === j.id) ? j.id : null;
  } catch (e) { console.error(`  IA: no pude elegir id afín (${e.message}).`); return null; }
}

// ── Borradores de «La duda del opositor» ───────────────────────────────────
// 1) La IA propone una duda nueva que cubra lo que está caliente y no esté ya en el banco.
export async function proponerDuda({ temas_calientes, dudas_existentes, leyes_permitidas = [] }) {
  const sistema = `Propones UNA duda nueva para «La duda del opositor» de BluCop (reels de preguntas legales sobre la policía, respondidas con la cita literal de un artículo del BOE). Debe ser una duda real que se hace la gente, contestable con UN artículo concreto, y distinta de las que ya existen. Solo puedes usar leyes de la lista permitida (ley_id exacto). Devuelve la pregunta (entre ¿?, máximo 75 caracteres, sin números de artículo), el ley_id y el número de artículo (articulo_num, como texto, tal cual se escribe en la ley, p. ej. "16" o "520"). Si no se te ocurre una buena, devuelve pregunta vacía.`;
  const usuario = `Temas calientes en el nicho (piezas ajenas que funcionan):\n${temas_calientes.map(t => `- ${t}`).join('\n')}\n\nDudas que YA tenemos:\n${dudas_existentes.map(t => `- ${t}`).join('\n')}\n\nLeyes permitidas (ley_id → ejemplo de artículo ya usado):\n${leyes_permitidas.map(l => `- ${l.ley_id}: ${l.ejemplo}`).join('\n') || '- cualquiera de BOE'}\n\nDevuelve JSON: {"pregunta":"","ley_id":"","articulo_num":""}`;
  const esquema = { type: 'object', additionalProperties: false, required: ['pregunta', 'ley_id', 'articulo_num'], properties: { pregunta: { type: 'string' }, ley_id: { type: 'string' }, articulo_num: { type: 'string' } } };
  try {
    const j = jsonDe(await mensaje({ modelo: MODELO_REDACTAR, system: sistema, usuario, schema: esquema, maxTokens: 2000, effort: 'medium' }));
    const pregunta = String(j.pregunta ?? '').trim();
    if (!/^¿.*\?$/.test(pregunta) || pregunta.length > 75 || !j.ley_id || !j.articulo_num) return null;
    if (leyes_permitidas.length && !leyes_permitidas.some(l => l.ley_id === j.ley_id)) return null;
    return { pregunta, ley_id: String(j.ley_id), articulo_num: String(j.articulo_num) };
  } catch (e) { console.error(`  IA: no pude proponer duda (${e.message}).`); return null; }
}

const norm = s => String(s ?? '').replace(/\s+/g, ' ').trim();

// 2) La IA redacta explicación / cita / subrayado SOLO desde el literal. Cita y subrayado se
//    verifican en código como subcadenas literales; la cita puede unir trozos con «…» (como el
//    banco existente). `aviso` (opcional) es el error de una validación anterior, para reintentar.
export async function redactarDuda({ pregunta, ley_id, articulo_num, contenido_literal, aviso = '' }) {
  const sistema = `Redactas una ficha de «La duda del opositor» de BluCop usando EXCLUSIVAMENTE el texto literal del artículo que se te da. Devuelves:
- veredicto: una palabra o dos en mayúsculas (máx. 16 caracteres), p. ej. SÍ, NO, DEPENDE, 72 HORAS no (sin cifras si puedes evitarlo).
- explicacion: entre 150 y 300 caracteres, español de España, tuteo, clara, se lee en voz alta: NO cites normas ni números de artículo (ni «artículo», «ley orgánica», «CE», «CP», «LO», fechas de ley); no añadas nada que no diga el literal.
- cita: un fragmento COPIADO LITERALMENTE del artículo (entre 40 y 220 caracteres). Si necesitas saltar partes, une trozos literales con « … ». Cada trozo debe aparecer tal cual en el literal.
- subrayado: la parte clave de la cita, copiada literal, sin « … » dentro.
No inventes nada.`;
  const usuario = `Pregunta: ${pregunta}\nLey: ${ley_id} · artículo ${articulo_num}\n${aviso ? `Intento anterior rechazado: ${aviso}\n` : ''}\nTEXTO LITERAL DEL ARTÍCULO:\n"""\n${String(contenido_literal).slice(0, 6000)}\n"""\n\nDevuelve JSON: {"veredicto":"","explicacion":"","cita":"","subrayado":""}`;
  const esquema = { type: 'object', additionalProperties: false, required: ['veredicto', 'explicacion', 'cita', 'subrayado'], properties: { veredicto: { type: 'string' }, explicacion: { type: 'string' }, cita: { type: 'string' }, subrayado: { type: 'string' } } };
  try {
    const j = jsonDe(await mensaje({ modelo: MODELO_REDACTAR, system: sistema, usuario, schema: esquema, maxTokens: 3000, effort: 'medium' }));
    return verificarDuda(j, contenido_literal);
  } catch (e) { console.error(`  IA: no pude redactar la duda (${e.message}).`); return null; }
}

// Comprobación en código: cita y subrayado son subcadenas literales del contenido. Si no, descarta.
export function verificarDuda(j, contenido_literal) {
  const lit = norm(contenido_literal);
  const cita = norm(j?.cita), subrayado = norm(j?.subrayado);
  const explicacion = norm(j?.explicacion), veredicto = norm(j?.veredicto);
  if (!cita || !subrayado || !explicacion || !veredicto) return null;
  const trozos = cita.split('…').map(norm).filter(Boolean);
  if (!trozos.length || !trozos.every(t => lit.includes(t))) return null;
  if (subrayado.includes('…') || !lit.includes(subrayado) || !cita.includes(subrayado)) return null;
  return { explicacion, cita, subrayado, veredicto };
}
