// Renderizador de reels ANIMADOS fotograma a fotograma (Playwright + ffmpeg), con voz
// (edge-tts), música y efectos. Sustituye al reel antiguo (2026-08 → 2026-10): un overlay
// estático de 10 s, mudo, sobre el vídeo desenfocado de la app, que se quedaba en 20-50 de
// alcance. El algoritmo de 2026 pondera el tiempo de visionado y los envíos por DM: un
// vídeo sin movimiento ni sonido no retiene a nadie en el scroll.
//
// Cómo funciona: la plantilla HTML expone `window.__setT(t)` y pinta el estado exacto del
// segundo `t` (sin CSS animations, que no son deterministas entre máquinas). Aquí se hace
// una captura por fotograma y ffmpeg las cose con la pista de audio. Es el mismo principio
// que Remotion, pero con el Playwright que ya tiene el motor y sin dependencias nuevas.
import { chromium } from 'playwright';
import { mkdirSync, existsSync, rmSync, readdirSync, writeFileSync } from 'node:fs';
import { execSync, spawnSync } from 'node:child_process';
import path from 'node:path';
import { RAIZ } from './util.mjs';

export const DIR_AUDIO = path.join(RAIZ, 'marca', 'audio');
export const audio = f => path.join(DIR_AUDIO, f);

// ── Voz: locutora de ElevenLabs; edge-tts de respaldo ──────────────────────
// Decisión del usuario (31-oct-2026): la voz de Álvaro (edge-tts) sonaba artificial; las
// automatizaciones pasan a una MUJER de tono periodístico y realista, como los vídeos de
// producto del 30-oct (ElevenLabs). Si no hay ELEVENLABS_API_KEY, la API falla o el cupo del
// mes no llega, se cae a edge-tts con voz femenina (Elvira). Devuelve la ruta del mp3 o null
// si no hay ninguna voz disponible (el reel sale sin voz y la línea de tiempo se acorta
// sola: la voz es un extra, nunca un punto de fallo).
export const VOZ_ELEVEN = process.env.ELEVENLABS_VOZ || 'XWuTx9ClCtLoYjuLF6Fa';   // Sheila (España)
export const MODELO_ELEVEN = process.env.ELEVENLABS_MODELO || 'eleven_v3';
export const VOZ = 'es-ES-ElviraNeural';

// ── Locución segura: la voz NUNCA lee referencias de normas ─────────────────
// Decisión del usuario (11-oct-2026): la voz leyó «Orden INT barra 859 barra 2023» en un
// reel y hubo que rehacerlo. La referencia completa sale ESCRITA en pantalla; la voz solo
// dice «esta orden», «esta ley», «este real decreto»… Todo texto que se sintetiza pasa por
// aquí (reels e historias), así ninguna plantilla puede saltarse la regla.
const NORMAS = [
  // [patrón del tipo de norma, sustituto]. El orden importa: lo más largo primero.
  [/Real\s+Decreto[\s-]+Legislativo/i, 'este real decreto legislativo', 'm'],
  [/Real\s+Decreto[\s-]+[Ll]ey/i, 'este real decreto ley', 'm'],
  [/Real\s+Decreto|R\.?\s?D\.?(?=\s*\d)/i, 'este real decreto', 'm'],
  [/Decreto[\s-]+[Ll]ey/i, 'este decreto ley', 'm'],
  [/Decreto/i, 'este decreto', 'm'],
  [/Ley\s+Org[aá]nica|L\.?\s?O\.?(?=\s*\d)/i, 'esta ley orgánica', 'f'],
  [/Ley/i, 'esta ley', 'f'],
  [/Orden(?:\s+Ministerial)?/i, 'esta orden', 'f'],
  [/Instrucci[oó]n/i, 'esta instrucción', 'f'],
  [/Resoluci[oó]n/i, 'esta resolución', 'f'],
  [/Circular/i, 'esta circular', 'f'],
  [/Reglamento\s*\((?:UE|CE)\)/i, 'este reglamento europeo', 'm'],
  [/Directiva(?:\s*\((?:UE|CE)\))?/i, 'esta directiva', 'f'],
];
const MESES = '(?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)';
export function vozSegura(texto) {
  let s = String(texto);
  for (const [tipo, sust, genero] of NORMAS) {
    // [artículo previo] + tipo + [siglas como INT, PCM, JUS] + número/año (o número suelto con año) + [, de 21 de julio]
    const re = new RegExp(
      `(\\b(?:del|de la|de el|al|a la|la|el|por la|por el|en la|en el|con la|con el)\\s+)?`
      + `(?:${tipo.source})\\s*(?:[A-ZÁÉÍÓÚ]{2,5}\\s*\\/\\s*)?\\d{1,5}(?:\\s*\\/\\s*\\d{2,4})`
      + `(?:\\s*,?\\s*de\\s+\\d{1,2}\\s+de\\s+${MESES})?`, 'gi');
    s = s.replace(re, (m, art) => {
      if (!art) return sust;
      const a = art.trim().toLowerCase();
      const prep = a.startsWith('de') ? 'de ' : a.startsWith('a') ? 'a ' : a.startsWith('por') ? 'por ' : a.startsWith('en') ? 'en ' : a.startsWith('con') ? 'con ' : '';
      return prep + sust;
    });
  }
  // Números romanos de anexos, títulos y capítulos: el TTS lee «Anexo I» como «anexo y».
  const ROM = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10, XI: 11, XII: 12 };
  const CARD = ['', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce'];
  const ORD = ['', 'primero', 'segundo', 'tercero', 'cuarto', 'quinto', 'sexto', 'séptimo', 'octavo', 'noveno', 'décimo', 'undécimo', 'duodécimo'];
  s = s.replace(/\b(Anexo|Título|Capítulo|Libro)\s+(XII|XI|X|IX|VIII|VII|VI|V|IV|III|II|I)\b/g,
    (m, pal, r) => `${pal} ${(pal === 'Anexo' ? CARD : ORD)[ROM[r]]}`);
  // Red de seguridad: cualquier «número/número» que quede (BOE, siglas raras) se calla.
  s = s.replace(/\b[A-ZÁÉÍÓÚ]{0,5}\s*\d{1,5}\s*\/\s*\d{2,4}\b/g, 'esta norma');
  return s.replace(/\s+([,.;:])/g, '$1').replace(/\s+/g, ' ').trim();
}

// Cupo de ElevenLabs: se consulta una vez por proceso y se lleva la cuenta en local. Se deja
// un margen para no rozar el límite del mes (pasado el cupo, el resto del mes va con edge-tts).
const MARGEN_CUPO = 1500;
let cupoEleven;   // undefined = sin consultar; null = no se pudo; número = caracteres que quedan
function quedanCaracteresEleven(clave) {
  if (cupoEleven !== undefined) return cupoEleven;
  cupoEleven = null;
  const r = spawnSync('curl', ['-s', '--max-time', '20', '-H', `xi-api-key: ${clave}`,
    'https://api.elevenlabs.io/v1/user/subscription'], { encoding: 'utf8', timeout: 30000 });
  try {
    const s = JSON.parse(r.stdout);
    if (Number.isFinite(s.character_limit)) cupoEleven = s.character_limit - s.character_count;
  } catch { /* sin datos: se intenta igual y, si la API lo rechaza, edge-tts */ }
  return cupoEleven;
}

// edge-tts habla de «+14%»; ElevenLabs, de velocidad 0,7-1,2. Su ritmo natural ya es algo más
// vivo, así que medio punto de velocidad por cada punto de edge-tts deja duraciones parecidas.
// Tope 1,08: por encima la locutora se atropella y pierde la entonación.
function velocidadEleven(rate) {
  const pct = parseFloat(String(rate)) || 0;
  return Math.min(1.08, Math.max(0.9, 1 + pct / 200));
}

// Ajustes por modelo: los v3/v4 solo aceptan estabilidad 0 / 0,5 / 1 (0,5 = «natural»); en el
// v2, bajar la estabilidad y subir un poco el estilo es lo que le da entonación de locutora.
function ajustesEleven(rate) {
  const v2 = /multilingual_v2|turbo|flash/.test(MODELO_ELEVEN);
  return v2
    ? { stability: 0.38, similarity_boost: 0.8, style: 0.3, use_speaker_boost: true, speed: velocidadEleven(rate) }
    : { stability: 0.5, similarity_boost: 0.8, use_speaker_boost: true, speed: velocidadEleven(rate) };
}

// ── Una sola toma para toda la locución de la pieza ────────────────────────
// Lo que hacía sonar robótica a la voz (31-oct-2026): cada frase se sintetizaba aparte, sin
// saber qué iba antes ni después, así que todas arrancaban en frío y cerraban con cadencia
// de punto final. Ahora el guion entero se lee de UNA tirada (como una locutora en cabina) y
// se corta por frases con las marcas de tiempo por carácter que devuelve ElevenLabs. Cada
// trozo conserva la entonación que tenía dentro del discurso.
function tomaEleven(trozos, destinos, rate, margen = MARGEN_CUPO) {
  const clave = process.env.ELEVENLABS_API_KEY;
  if (!clave || process.env.VOZ_SOLO_EDGE) return false;
  // Cada trozo cierra con puntuación para que la locutora haga la pausa donde va el corte.
  const partes = trozos.map(t => (/[.?!…:;]$/.test(t) ? t : `${t}.`));
  const texto = partes.join(' ');
  const bruto = quedanCaracteresEleven(clave);
  const quedan = bruto === null ? null : bruto - margen;
  if (quedan !== null && quedan < texto.length) {
    console.error(`Aviso: cupo de ElevenLabs agotado este mes (quedan ${quedan}). Voz de edge-tts.`);
    return false;
  }
  const cuerpo = JSON.stringify({ text: texto, model_id: MODELO_ELEVEN, language_code: 'es', voice_settings: ajustesEleven(rate) });
  const r = spawnSync('curl', ['-s', '--max-time', '90', '-w', '\n%{http_code}', '-X', 'POST',
    `https://api.elevenlabs.io/v1/text-to-speech/${VOZ_ELEVEN}/with-timestamps?output_format=mp3_44100_128`,
    '-H', `xi-api-key: ${clave}`, '-H', 'Content-Type: application/json', '--data-binary', '@-'],
    { input: cuerpo, encoding: 'utf8', timeout: 120000, maxBuffer: 64 * 1024 * 1024 });
  const salida = r.stdout ?? '';
  const codigo = salida.slice(salida.lastIndexOf('\n') + 1);
  let datos = null;
  try { if (codigo === '200') datos = JSON.parse(salida.slice(0, salida.lastIndexOf('\n'))); } catch { /* respuesta rota */ }
  const al = datos?.alignment;
  if (!datos?.audio_base64 || !al?.character_start_times_seconds?.length) {
    console.error(`Aviso: ElevenLabs respondió ${codigo || r.error?.message || 'sin respuesta'}. Voz de edge-tts.`);
    return false;
  }
  if (cupoEleven != null) cupoEleven -= texto.length;
  const toma = destinos[0].replace(/\.mp3$/, '') + '-toma.mp3';
  writeFileSync(toma, Buffer.from(datos.audio_base64, 'base64'));
  const total = duracionAudio(toma);
  const ini = al.character_start_times_seconds, fin = al.character_end_times_seconds;
  // Posición de cada trozo dentro del texto (la alineación va carácter a carácter del texto enviado).
  const rangos = []; let pos = 0;
  for (const p of partes) { rangos.push([pos, pos + p.length - 1]); pos += p.length + 1; }
  const n = Math.min(ini.length, texto.length);
  const t0 = k => ini[Math.min(k, n - 1)], t1 = k => fin[Math.min(k, n - 1)];
  // Corte entre trozos: casi toda la pausa se queda al final del anterior (la respiración
  // pertenece a la frase que termina) y el siguiente arranca como mucho 0,12 s antes de hablar.
  const cortes = rangos.map(([a, b], i) => {
    const desde = i === 0 ? 0 : Math.max(t1(rangos[i - 1][1]) + 0.6 * (t0(a) - t1(rangos[i - 1][1])), t0(a) - 0.12);
    const hasta = i === rangos.length - 1 ? total : Math.min(t1(b) + 0.6 * (t0(rangos[i + 1][0]) - t1(b)), t1(b) + 0.35);
    return [Math.max(0, desde), Math.max(desde + 0.2, hasta)];
  });
  for (let i = 0; i < destinos.length; i++) {
    const [d, h] = cortes[i];
    const dur = (h - d).toFixed(3);
    spawnSync('ffmpeg', ['-y', '-v', 'error', '-ss', d.toFixed(3), '-t', dur, '-i', toma,
      '-af', `afade=t=in:d=0.015,afade=t=out:st=${Math.max(0, h - d - 0.04).toFixed(3)}:d=0.04`,
      '-c:a', 'libmp3lame', '-q:a', '2', destinos[i]], { encoding: 'utf8' });
    if (!existsSync(destinos[i]) || duracionAudio(destinos[i]) < 0.2) { rmSync(toma, { force: true }); return false; }
  }
  rmSync(toma, { force: true });
  return true;
}

function sintetizarEdge(limpio, destino, voz, rate) {
  // `/usr/bin/python3` al final: en el Mac de Nohaila `python3` (Homebrew 3.14) no trae edge_tts,
  // pero el Python del sistema sí (octubre 2026).
  for (const cmd of [['python3', '-m', 'edge_tts'], ['edge-tts'], ['/usr/bin/python3', '-m', 'edge_tts']]) {
    const r = spawnSync(cmd[0], [...cmd.slice(1), '--voice', voz, `--rate=${rate}`, '--text', limpio, '--write-media', destino],
      { encoding: 'utf8', timeout: 90000 });
    if (r.status === 0 && existsSync(destino) && duracionAudio(destino) > 0.3) return destino;
  }
  console.error('Aviso: sin edge-tts (python3 -m edge_tts). El reel sale sin voz.');
  return null;
}

export function sintetizarVoz(texto, destino, { voz = VOZ, rate = '+14%' } = {}) {
  return sintetizarSecuencia([texto], [destino], { voz, rate })[0];
}

// Toda la locución de una pieza de una vez: devuelve una ruta (o null) por trozo, en orden.
// Con ElevenLabs sale de una sola toma; con edge-tts, frase a frase como antes.
// Piezas especiales con el cupo justo: `margenCupo` sustituye al margen de seguridad del mes y
// `soloEleven` quita el respaldo de edge-tts (si ElevenLabs no puede, la pieza sale sin voz).
export function sintetizarSecuencia(textos, destinos, { voz = VOZ, rate = '+14%', margenCupo = MARGEN_CUPO, soloEleven = false } = {}) {
  const limpios = textos.map(t => vozSegura(t ?? '').replace(/\s+/g, ' ').trim());
  const conTexto = limpios.map((t, i) => i).filter(i => limpios[i]);
  const salida = limpios.map(() => null);
  if (!conTexto.length) return salida;
  if (tomaEleven(conTexto.map(i => limpios[i]), conTexto.map(i => destinos[i]), rate, margenCupo)) {
    for (const i of conTexto) salida[i] = destinos[i];
    return salida;
  }
  if (soloEleven) return salida;
  // Respaldo: o toda la pieza con voz o ninguna (un reel con media locución queda peor que mudo).
  for (const i of conTexto) {
    salida[i] = sintetizarEdge(limpios[i], destinos[i], voz, rate);
    if (!salida[i]) {
      for (const j of conTexto) rmSync(destinos[j], { force: true });
      return limpios.map(() => null);
    }
  }
  return salida;
}

export function duracionAudio(fichero) {
  try {
    const out = execSync(`ffprobe -v error -show_entries format=duration -of csv=p=0 "${fichero}"`, { encoding: 'utf8' });
    return parseFloat(out) || 0;
  } catch { return 0; }
}

// ── Fotogramas ─────────────────────────────────────────────────────────────
export async function capturarFotogramas(html, { duracion, fps = 24, dir, ancho = 1080, alto = 1920 }) {
  const dirFrames = path.join(dir, 'frames');
  if (existsSync(dirFrames)) rmSync(dirFrames, { recursive: true });
  mkdirSync(dirFrames, { recursive: true });
  const navegador = await chromium.launch();
  const pagina = await navegador.newPage({ viewport: { width: ancho, height: alto }, deviceScaleFactor: 1 });
  await pagina.setContent(html, { waitUntil: 'networkidle' });
  // Las fuentes web/emoji tardan un pelo en asentarse; un primer render en caliente evita
  // que el fotograma 0 salga con una tipografía distinta al resto.
  await pagina.evaluate(() => document.fonts?.ready);
  const total = Math.ceil(duracion * fps);
  const t0 = Date.now();
  for (let i = 0; i < total; i++) {
    await pagina.evaluate(t => window.__setT(t), i / fps);
    await pagina.screenshot({ path: path.join(dirFrames, `f${String(i).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 86 });
  }
  await navegador.close();
  console.error(`fotogramas: ${total} en ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  return dirFrames;
}

// ── Montaje (vídeo + música + efectos + voz) ───────────────────────────────
// pistas: [{ fichero, t, volumen, desde?, hasta?, fadeOut? }]  (t = segundo en que entra)
// La música va con "ducking" simple: baja mientras suena la voz.
export function montarReel({ dirFrames, fps = 24, duracion, salida, musica = null, pistas = [], vozRango = null }) {
  const entradas = [`-framerate ${fps} -i "${path.join(dirFrames, 'f%05d.jpg')}"`];
  const filtros = [];
  const etiquetas = [];
  let idx = 1;
  const fmt = 'aformat=sample_rates=48000:channel_layouts=stereo';

  if (musica) {
    entradas.push(`-i "${musica.fichero}"`);
    const desde = musica.desde ?? 0;
    const vol = musica.volumen ?? 0.16;
    const duck = vozRango ? `volume='if(between(t,${vozRango[0].toFixed(2)},${vozRango[1].toFixed(2)}),${(vol * 0.45).toFixed(3)},${vol})':eval=frame` : `volume=${vol}`;
    filtros.push(`[${idx}:a]atrim=start=${desde},asetpts=PTS-STARTPTS,${fmt},${duck},afade=t=in:st=0:d=0.8,afade=t=out:st=${(duracion - 2.2).toFixed(2)}:d=2.2[m]`);
    etiquetas.push('[m]');
    idx++;
  }
  for (const p of pistas) {
    entradas.push(`-i "${p.fichero}"`);
    const ms = Math.max(0, Math.round(p.t * 1000));
    const partes = [`${fmt}`];
    if (p.hasta) partes.push(`atrim=end=${p.hasta}`);
    partes.push(`volume=${p.volumen ?? 1}`, `adelay=${ms}|${ms}`);
    filtros.push(`[${idx}:a]${partes.join(',')}[a${idx}]`);
    etiquetas.push(`[a${idx}]`);
    idx++;
  }
  let mapaAudio;
  if (etiquetas.length) {
    filtros.push(`${etiquetas.join('')}amix=inputs=${etiquetas.length}:duration=longest:normalize=0,alimiter=limit=0.95[aout]`);
    mapaAudio = '-map "[aout]"';
  } else {
    entradas.push('-f lavfi -i anullsrc=r=48000:cl=stereo');
    mapaAudio = `-map ${idx}:a`;
  }
  const filtro = filtros.length ? `-filter_complex "${filtros.join(';')}"` : '';
  execSync(`ffmpeg -hide_banner -loglevel error -y ${entradas.join(' ')} ${filtro} -map 0:v ${mapaAudio} \
    -t ${duracion} -r ${fps} -c:v libx264 -pix_fmt yuv420p -preset medium -crf 19 -movflags +faststart -c:a aac -b:a 160k "${salida}"`,
  { stdio: 'inherit' });
  // Los fotogramas pesan decenas de MB: fuera una vez montado el vídeo.
  rmSync(dirFrames, { recursive: true, force: true });
  return salida;
}

export function limpiarFrames(dir) {
  const d = path.join(dir, 'frames');
  if (existsSync(d)) rmSync(d, { recursive: true, force: true });
}

export function numFrames(dirFrames) {
  return readdirSync(dirFrames).filter(f => f.endsWith('.jpg')).length;
}
