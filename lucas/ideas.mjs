// Bot nocturno de ideas para las Historias de Lucas (desde 2026-11-19).
//   node lucas/ideas.mjs                → propone 3 guiones + 1 parodia, los guarda y avisa por Telegram
//   node lucas/ideas.mjs --ensayo       → lo mismo, sin guardar en kv ni avisar (escribe el .md en local)
//   node lucas/ideas.mjs --sin-telegram → guarda pero no avisa
//
// Qué mira: lo que el radar ya ha minado esa madrugada (kv `radar_patrones`: temas y ganchos que
// ganan en el mercado, y qué reparte de lo nuestro) + preguntas REALES de examen oficial que aún no
// se han usado en una historia. Qué deja: `lucas/ideas/<fecha>.md` (lo commitea el flujo), kv
// `lucas_ideas` (historial de 30 días, para no repetir pregunta) y un mensaje al Telegram del dueño.
// El bot PROPONE; producir un guion (voz + animación) se decide a mano: cuesta cupo de la locutora.
//
// Reglas que se validan en código (lo que no valida, se descarta): la pregunta es una de las
// candidatas, la respuesta que da el guion es la oficial, tres opciones, 7-10 frases, sin siglas en
// la locución, sin leer referencias de normas, sin cifras de usuarios o aprobados.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { RAIZ, sql, kvLeer, kvGuardar, hoyMadrid, envDeZshenv } from '../lib/util.mjs';

const args = new Set(process.argv.slice(2));
const ENSAYO = args.has('--ensayo');
const MODELO = process.env.LUCAS_MODELO ?? 'claude-sonnet-5-5';
const hoy = hoyMadrid();

// ── 1. Contexto: radar + historias ya hechas ────────────────────────────────
const radar = await kvLeer('radar_patrones').catch(() => null);
const historial = (await kvLeer('lucas_ideas').catch(() => null)) ?? { dias: [] };
const calendario = JSON.parse(readFileSync(path.join(RAIZ, 'lucas', 'calendario.json'), 'utf8')).historias ?? [];
const yaPropuestas = new Set(historial.dias.flatMap(d => d.ids ?? []));
const ganadoras = (radar?.ganadoras ?? []).slice(0, 12).map(g => ({
  cuenta: g.cuenta, plataforma: g.plataforma, vistas: g.vistas, tema: g.clasificacion?.tema,
  gancho_tipo: g.clasificacion?.gancho_tipo, gancho: (g.clasificacion?.gancho_texto ?? g.texto ?? '').slice(0, 140),
}));

// ── 2. Candidatas: preguntas oficiales cortas, de tres opciones, con explicación ──
const filas = await sql(`
  select p.id, p.anio_examen, p.tema_numero, p.enunciado, left(p.explicacion, 420) as explicacion,
         json_agg(json_build_object('letra', r.letra, 'texto', r.texto, 'correcta', r.es_correcta) order by r.letra) as opciones
  from preguntas p join respuestas r on r.pregunta_id = p.id
  where p.activo and p.es_examen_oficial and p.oposicion_codigo = 'escala_basica'
    and coalesce(p.calidad_score_v2, 5) >= 4 and p.anio_examen >= 2021
    and length(p.enunciado) between 30 and 150 and length(coalesce(p.explicacion, '')) > 60
  group by p.id
  having count(*) = 3 and bool_and(length(r.texto) < 40) and count(*) filter (where r.es_correcta) = 1
  order by random() limit 60;`);
const candidatas = filas.filter(p => !yaPropuestas.has(p.id)).slice(0, 28);
if (candidatas.length < 6) throw new Error(`Solo ${candidatas.length} preguntas candidatas`);

// ── 3. Pedir los guiones ────────────────────────────────────────────────────
const SISTEMA = `Eres el guionista de «Historias de Lucas», una serie de vídeos verticales de 30-35 s para TikTok e Instagram de BluCop (app para preparar la oposición a Policía Nacional, Escala Básica). Lucas es un opositor dibujado como muñeco de palo. Cada vídeo cuenta una mini historia sobre UNA pregunta real de examen oficial.

Estructura fija (8 o 9 frases de locución, 75-95 palabras en total):
1. Gancho con conflicto o curiosidad (0-3 s). Cada guion abre de forma distinta: una escena, un dato chocante, un reto.
2. «Examen de Policía Nacional, dos mil veinticinco.» (el año en letra; no inventes el número de pregunta).
3. La pregunta, dicha de forma natural.
4. Las tres opciones en forma de pregunta: «¿X? ¿Y? ¿O… Z?».
5-6. Por qué duda Lucas y por qué engañan las opciones falsas (solo hechos seguros y sacados de la explicación; si no estás seguro de un dato, no lo digas).
7. La respuesta correcta, con suspense.
8. Un truco de memoria corto y verdadero.
9. Cierre: una frase + «¡Entrena con preguntas reales en BluCop!» (o «¡Entrena en BluCop!»).

Reglas duras:
- Español de España, tono cercano y con humor, sin coloquialismos vulgares.
- Cada frase empieza con una etiqueta de interpretación en inglés entre corchetes para la locutora, por ejemplo [tense], [energetic narrator], [intrigued], [playful, teasing], [doubtful], [firm], [suspense, slow], [excited, triumphant], [cheerful, conspiratorial], [warm, encouraging]. Puede haber una segunda etiqueta a mitad de frase.
- NUNCA siglas ni acrónimos en la locución ni en pantalla (escribe «Unión Europea», «Constitución», «Policía Nacional»).
- La voz NUNCA lee la referencia de una norma («Ley Orgánica 4/2015»): di «esta ley». Los números, en letra.
- Nada de cifras inventadas (usuarios, aprobados, «la que más se falla»). No menciones academias.
- No cambies el sentido de la pregunta ni de las opciones. La respuesta correcta es la marcada como oficial.
- «escenas»: 5-7 ideas visuales concretas y graciosas para animar con muñecos de palo (una por tramo de la historia).
- Elige las preguntas con más «chispa»: las que tienen una opción trampa lógica o un truco de memoria claro. Si los datos del radar muestran un tema o tipo de gancho que funciona, aprovéchalo.

Además propón UNA idea de parodia de una escena famosa de cine (sin nombrar la película, los personajes ni usar nada de su metraje: solo la situación reconocible, recreada con Lucas) con un guiño a la oposición y cierre en BluCop.

Devuelve SOLO un objeto JSON con esta forma:
{"guiones":[{"pregunta_id":"…","titulo":"…","por_que":"una línea: por qué esta pregunta y este gancho","gancho":"texto para la publicación, máx. 70 caracteres","frases":["[tense] …", …],"respuesta_letra":"A|B|C","truco":"…","escenas":["…"],"contexto":"2 frases para el texto de la publicación","pie":"💬 pregunta para comentarios"}],"parodia":{"titulo":"…","escena":"qué escena de cine se parodia, descrita sin nombres propios","guion":["frase 1", …],"guino_oposicion":"…"}}
Exactamente 3 guiones, de tres preguntas distintas.`;

const usuario = JSON.stringify({
  fecha: hoy,
  radar: { resumen: radar?.resumen_md ?? 'sin datos', ganadoras_mercado: ganadoras, lo_nuestro_mejor: radar?.propias?.mejor ?? [] },
  historias_ya_hechas: calendario.map(h => h.gancho),
  preguntas_candidatas: candidatas,
});

async function pedir() {
  const clave = envDeZshenv('ANTHROPIC_API_KEY');
  if (!clave) throw new Error('Falta ANTHROPIC_API_KEY');
  const base = process.env.ANTHROPIC_BASE_URL ?? 'https://api.anthropic.com';
  let ultimo;
  for (let i = 0; i < 4; i++) {
    try {
      const res = await fetch(`${base}/v1/messages`, {
        method: 'POST',
        headers: { 'x-api-key': clave, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
        body: JSON.stringify({ model: MODELO, max_tokens: 8000, system: SISTEMA, messages: [{ role: 'user', content: usuario }] }),
        signal: AbortSignal.timeout(180_000),
      });
      const texto = await res.text();
      if (res.status === 429 || res.status >= 500) { ultimo = new Error(`Anthropic ${res.status}`); await new Promise(r => setTimeout(r, 3000 * (i + 1))); continue; }
      if (!res.ok) throw new Error(`Anthropic ${res.status}: ${texto.slice(0, 300)}`);
      const j = JSON.parse(texto);
      const t = (j.content ?? []).filter(b => b.type === 'text').map(b => b.text).join('').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
      const a = t.indexOf('{'), b = t.lastIndexOf('}');
      return JSON.parse(t.slice(a, b + 1));
    } catch (e) { ultimo = e; if (!/Anthropic 4\d\d/.test(e.message)) { await new Promise(r => setTimeout(r, 2000)); continue; } throw e; }
  }
  throw ultimo;
}

// ── 4. Validar ──────────────────────────────────────────────────────────────
const sinTags = s => String(s).replace(/\[[^\]]*\]/g, ' ').replace(/\s+/g, ' ').trim();
const SIGLAS = /\b(?!BluCop\b)(?:[A-ZÁÉÍÓÚÑ]{2,6})\b(?<!\b(?:NO|EL|LA|DE|UN|SI|YA|ES|LOS|LAS|QUE|CON|POR|DEL|SIN|NI|SU|AL|EN|SE|TE|TU|MI|ME|LO|HAY|MAS|UNA|DOS|TRES)\b)/;
function validar(g) {
  const p = candidatas.find(c => c.id === g.pregunta_id);
  if (!p) return 'la pregunta no es una candidata';
  const oficial = p.opciones.find(o => o.correcta)?.letra;
  if (String(g.respuesta_letra).toUpperCase() !== String(oficial).toUpperCase()) return `respuesta ${g.respuesta_letra} ≠ oficial ${oficial}`;
  if (!Array.isArray(g.frases) || g.frases.length < 7 || g.frases.length > 10) return 'número de frases fuera de 7-10';
  const texto = g.frases.map(sinTags).join(' ');
  const palabras = texto.split(/\s+/).length;
  if (palabras < 60 || palabras > 115) return `locución de ${palabras} palabras`;
  const m = texto.match(SIGLAS); if (m) return `sigla en la locución: ${m[0]}`;
  if (/\d/.test(texto)) return 'cifras en número en la locución';
  if (!/BluCop/.test(g.frases.at(-1))) return 'el cierre no nombra BluCop';
  const correcta = p.opciones.find(o => o.correcta).texto.replace(/[.\s]+$/, '').toLowerCase();
  g._pregunta = p; g._correcta = correcta; g._palabras = palabras;
  return null;
}

let datos, buenos = [];
for (let intento = 0; intento < 2 && buenos.length < 2; intento++) {
  datos = await pedir();
  buenos = [];
  for (const g of datos.guiones ?? []) {
    const fallo = validar(g);
    if (fallo) console.error(`descartado «${g.titulo}»: ${fallo}`); else if (!buenos.some(b => b.pregunta_id === g.pregunta_id)) buenos.push(g);
  }
}
if (!buenos.length) throw new Error('Ningún guion pasó la validación');

// ── 5. Guardar ──────────────────────────────────────────────────────────────
const md = [`# Ideas de Lucas · ${hoy}`, '',
  `> Propuestas automáticas a partir del radar de esta madrugada y de preguntas oficiales sin usar. Nada está producido: para hacer uno, pídelo («produce el guion 2 del ${hoy}»).`, '',
  radar?.resumen_md ? `**Radar:**\n${radar.resumen_md}\n` : '',
  ...buenos.flatMap((g, i) => {
    const p = g._pregunta;
    return [`## ${i + 1}. ${g.titulo}`, '',
      `**Pregunta real** (examen de ${p.anio_examen}${p.numero_pregunta ? `, n.º ${p.numero_pregunta}` : ''}; id \`${p.id}\`): ${p.enunciado}`,
      p.opciones.map(o => `- ${o.letra}) ${o.texto}${o.correcta ? ' ✅' : ''}`).join('\n'), '',
      `**Por qué:** ${g.por_que ?? ''}`, '', `**Gancho de la publicación:** ${g.gancho}`, '',
      '**Locución:**', ...g.frases.map((f, k) => `${k + 1}. ${f}`), '', `**Truco:** ${g.truco}`, '',
      '**Escenas:**', ...(g.escenas ?? []).map(e => `- ${e}`), '',
      `**Texto:** ${g.contexto ?? ''}\n${g.pie ?? ''}`, '',
      '```json', JSON.stringify({ frases: g.frases }, null, 1), '```', ''];
  }),
  datos.parodia ? [`## Parodia de cine: ${datos.parodia.titulo}`, '', `**Escena:** ${datos.parodia.escena}`, '',
    ...(datos.parodia.guion ?? []).map((f, k) => `${k + 1}. ${f}`), '', `**Guiño:** ${datos.parodia.guino_oposicion ?? ''}`, ''].join('\n') : '',
].join('\n');
const dir = path.join(RAIZ, 'lucas', 'ideas'); mkdirSync(dir, { recursive: true });
writeFileSync(path.join(dir, `${hoy}.md`), md);
console.error(`ideas: ${buenos.length} guiones en lucas/ideas/${hoy}.md`);

if (!ENSAYO) {
  historial.dias = [{ fecha: hoy, ids: buenos.map(g => g.pregunta_id), titulos: buenos.map(g => g.titulo) }, ...historial.dias.filter(d => d.fecha !== hoy)].slice(0, 30);
  await kvGuardar('lucas_ideas', historial);
}

// ── 6. Aviso por Telegram (bot de avisos; el token vive en Vault y no sale de la base) ──
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const mensaje = [`💡 <b>Ideas de Lucas para hoy</b> (${hoy})`, '',
  ...buenos.map((g, i) => `<b>${i + 1}. ${esc(g.titulo)}</b>\n«${esc(sinTags(g.frases[0]))}»\n✅ ${esc(g._pregunta.opciones.find(o => o.correcta).texto)} · examen de ${g._pregunta.anio_examen}\n🧠 ${esc(g.truco)}`),
  datos.parodia ? `\n🎬 <b>Parodia:</b> ${esc(datos.parodia.titulo)}. ${esc(datos.parodia.guino_oposicion ?? '')}` : '',
  '\nGuiones completos en el motor de redes: lucas/ideas/' + hoy + '.md. Dime cuál produzco.'].join('\n\n').slice(0, 3900);
console.log(mensaje);
if (!ENSAYO && !args.has('--sin-telegram')) {
  try {
    const r = await sql(`select net.http_post(
      url := 'https://api.telegram.org/bot' || (select decrypted_secret from vault.decrypted_secrets where name = 'telegram_avisos_token') || '/sendMessage',
      body := jsonb_build_object('chat_id', (select decrypted_secret from vault.decrypted_secrets where name = 'telegram_avisos_chat'),
        'parse_mode', 'HTML', 'disable_web_page_preview', true, 'text', $lucas$${mensaje.replace(/\$lucas\$/g, '')}$lucas$),
      timeout_milliseconds := 30000) as envio;`);
    console.error(`telegram: en cola (${JSON.stringify(r).slice(0, 80)})`);
  } catch (e) { console.error(`telegram: no se pudo avisar (${e.message.slice(0, 200)}). Las ideas están en el .md.`); }
}
